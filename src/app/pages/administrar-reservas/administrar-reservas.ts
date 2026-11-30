import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Reservas } from '../../services/reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { Servicios } from '../../services/servicios';
import { Usuarios } from '../../services/usuarios';
import { PerfilUsuario } from '../../services/auth';
import { Reserva } from '../../models/reserva';
import { formatearFecha } from '../../utils/fechas';
import { Icono } from '../../shared/icono/icono';
import { ReservasSeguras } from '../../services/reservas-seguras';



import {
  auditarReservas,
  ResultadoAuditoria
} from '../../utils/auditoria-reservas';


import {
  prepararMigracionBloques,
  PlanMigracion
} from '../../utils/migracion-bloques';



type FiltroEstado = 'TODOS' | Reserva['estado'];

@Component({
  selector: 'app-administrar-reservas',
  imports: [RouterLink, Icono],
  templateUrl: './administrar-reservas.html',
  styleUrl: './administrar-reservas.css'
})
export class AdministrarReservas implements OnInit {
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);
  private serviciosFirestore = inject(Servicios);
  private usuariosFirestore = inject(Usuarios);
  private reservasApi = inject(ReservasSeguras);


  // Datos cargados desde Firestore.
  reservas = signal<Reserva[]>([]);
  nombresServicios = signal<Record<string, string>>({});
  clientes = signal<Record<string, PerfilUsuario>>({});

  // Filtros.
  filtroFecha = signal('');
  filtroEstado = signal<FiltroEstado>('TODOS');

  // Estado de la pantalla.
  cargando = signal(true);
  procesandoId = signal('');
  mensaje = signal('');
  error = signal('');


  // Estado de la auditoría.
  auditando = signal(false);
  resultadoAuditoria = signal<ResultadoAuditoria | null>(null);
  errorAuditoria = signal('');


  // Estado de la vista previa de migración.
  preparandoMigracion = signal(false);
  planMigracion = signal<PlanMigracion | null>(null);
  errorMigracion = signal('');



  // Reservas que cumplen los filtros, ordenadas por fecha y hora.
  reservasFiltradas = computed(() =>
    this.reservas()
      .filter(r => !this.filtroFecha() || r.fecha === this.filtroFecha())
      .filter(r => this.filtroEstado() === 'TODOS' || r.estado === this.filtroEstado())
      .sort((a, b) =>
        `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`)
      )
  );

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }


  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');

    // El diagnóstico anterior deja de ser válido
    // cuando volvemos a cargar las reservas.
    this.resultadoAuditoria.set(null);
    this.errorAuditoria.set('');


    this.planMigracion.set(null);
    this.errorMigracion.set('');



    try {
      const [reservas, servicios, clientes] = await Promise.all([
        this.reservasFirestore.obtenerReservas(),
        this.serviciosFirestore.obtenerServicios(),
        this.usuariosFirestore.obtenerUsuarios()
      ]);

      this.reservas.set(reservas);
      this.nombresServicios.set(Object.fromEntries(servicios.map(s => [s.id!, s.nombre])));
      this.clientes.set(clientes);
    } catch (error) {
      console.error('Error al cargar reservas:', error);
      this.error.set('No se pudieron cargar las reservas. Verifica que tu cuenta sea administradora.');
    } finally {
      this.cargando.set(false);
    }
  }


  // Comprueba la integridad de las reservas existentes.
  // No crea, modifica ni elimina documentos.
  async ejecutarAuditoria(): Promise<void> {

    if (this.auditando() || this.cargando() || this.procesandoId()) {
      return;
    }

    this.auditando.set(true);
    this.errorAuditoria.set('');
    this.resultadoAuditoria.set(null);

    try {
      const [reservas, ocupaciones] = await Promise.all([
        this.reservasFirestore.obtenerReservas(),
        this.reservasFirestore.obtenerOcupacionesParaAuditoria()
      ]);

      const resultado = auditarReservas(
        reservas,
        ocupaciones
      );

      this.resultadoAuditoria.set(resultado);

    } catch (error) {
      console.error('Error de auditoría:', error);

      this.errorAuditoria.set(
        'No se pudo ejecutar la auditoría de reservas.'
      );
    } finally {
      this.auditando.set(false);
    }
  }


  // Genera una vista previa sin modificar Firebase.
  async prepararVistaMigracion(): Promise<void> {
    if (
      this.preparandoMigracion() ||
      this.auditando() ||
      this.cargando() ||
      !!this.procesandoId()
    ) {
      return;
    }

    this.preparandoMigracion.set(true);
    this.errorMigracion.set('');
    this.planMigracion.set(null);

    try {
      const [reservas, ocupaciones] = await Promise.all([
        this.reservasFirestore.obtenerReservas(),
        this.reservasFirestore.obtenerOcupacionesParaAuditoria()
      ]);

      // Vista preliminar: todavía NO se han consultado
      // los documentos existentes en bloquesOcupados.
      const plan = prepararMigracionBloques(
        reservas,
        ocupaciones
      );

      this.planMigracion.set(plan);

    } catch (error) {
      console.error('Error al preparar migración:', error);

      this.errorMigracion.set(
        'No se pudo preparar la vista previa de migración.'
      );
    } finally {
      this.preparandoMigracion.set(false);
    }
  }



  cambiarFecha(valor: string): void {
    this.filtroFecha.set(valor);
  }

  cambiarEstado(valor: string): void {
    this.filtroEstado.set(valor as FiltroEstado);
  }

  limpiarFiltros(): void {
    this.filtroFecha.set('');
    this.filtroEstado.set('TODOS');
  }

  nombreCliente(clienteId: string): string {
    const cliente = this.clientes()[clienteId];
    return cliente ? `${cliente.nombre} (${cliente.email})` : 'Cliente';
  }

  // Describe una reserva con datos legibles en lugar de su ID interno.
  // "lunes 30 de noviembre, 09:00–10:00 · Ana Pérez · 0991234567"
  describirReserva(id: string): string {
    const reserva = this.reservas().find(r => r.id === id);

    if (!reserva) {
      return 'Reserva no encontrada en la lista';
    }

    return `${formatearFecha(reserva.fecha)}, ${reserva.horaInicio}–${reserva.horaFin} · ` +
      this.contactoReserva(reserva);
  }

  // Reemplaza IDs de reservas y de bloques dentro de un mensaje de diagnóstico.
  sinIdentificadores(texto: string): string {
    let resultado = texto;

    for (const reserva of this.reservas()) {
      if (reserva.id && resultado.includes(reserva.id)) {
        resultado = resultado.split(reserva.id).join(`(${this.describirReserva(reserva.id)})`);
      }
    }

    // Bloques: "cecilia_2026-11-30_0915" -> "bloque de las 09:15"
    return resultado.replace(
      /\b[\w-]+_(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})\b/g,
      (_c, fecha: string, hh: string, mm: string) => `bloque de las ${hh}:${mm} (${formatearFecha(fecha)})`
    );
  }

  // Nombre y teléfono a mostrar según el tipo de cliente de la reserva.
  contactoReserva(reserva: Reserva): string {
    if (reserva.tipoCliente === 'INVITADO') {
      return `${reserva.invitadoNombre || 'Invitado'} · ${reserva.invitadoTelefono ?? ''}`;
    }

    if (reserva.tipoCliente === 'FICHA') {
      return `${reserva.clienteNombre || 'Cliente'} · ${reserva.clienteTelefono ?? ''} (sin cuenta)`;
    }

    const perfil = this.clientes()[reserva.clienteId];

    if (!perfil) {
      return reserva.clienteNombre || 'Cliente';
    }

    const contacto = perfil.telefono || perfil.email;
    return contacto ? `${perfil.nombre} · ${contacto}` : perfil.nombre;
  }

  // El admin puede cancelar cualquier reserva confirmada.
  puedeCancelar(reserva: Reserva): boolean {
    return reserva.estado === 'CONFIRMADA';
  }

  // Solo se marca como atendida cuando ya terminó su horario.
  puedeMarcarAtendida(reserva: Reserva): boolean {
    return (
      reserva.estado === 'CONFIRMADA' &&
      !this.reglas.esFutura(reserva.fecha, reserva.horaFin)
    );
  }

  async cancelar(reserva: Reserva): Promise<void> {
    if (!reserva.id || !this.puedeCancelar(reserva)) {
      return;
    }

    if (!confirm(`¿Cancelar la reserva del ${reserva.fecha} a las ${reserva.horaInicio}?`)) {
      return;
    }

    await this.ejecutar(
      reserva,

      () => this.reservasApi.cancelar(reserva.id!),
      'CANCELADA',
      'Reserva cancelada. El horario quedó libre.'
    );
  }

  async marcarAtendida(reserva: Reserva): Promise<void> {
    if (!reserva.id || !this.puedeMarcarAtendida(reserva)) {
      return;
    }

    // La reserva atendida conserva su horario ocupado (historial).
    await this.ejecutar(
      reserva,
      () => this.reservasFirestore.actualizarEstado(reserva.id!, 'ATENDIDA'),
      'ATENDIDA',
      'Reserva marcada como atendida.'
    );
  }

  // Ejecuta la operación en Firestore y actualiza la lista local.
  private async ejecutar(
    reserva: Reserva,
    operacion: () => Promise<void>,
    nuevoEstado: Reserva['estado'],
    textoExito: string
  ): Promise<void> {
    this.procesandoId.set(reserva.id!);
    this.mensaje.set('');
    this.error.set('');

    try {

      await operacion();

      // Actualizar los datos mostrados.
      this.reservas.update(lista =>
        lista.map(r =>
          r.id === reserva.id
            ? { ...r, estado: nuevoEstado }
            : r
        )
      );

      // El resultado anterior de auditoría
      // ya no representa necesariamente el estado actual.

      this.resultadoAuditoria.set(null);
      this.errorAuditoria.set('');

      // Invalidar también la vista previa de migración.
      this.planMigracion.set(null);
      this.errorMigracion.set('');

      this.mensaje.set(textoExito);


    } catch (error) {
      console.error('Error al actualizar la reserva:', error);
      this.error.set('No se pudo actualizar la reserva.');
    } finally {
      this.procesandoId.set('');
    }
  }
}
