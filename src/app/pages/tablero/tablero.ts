import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService, PerfilUsuario } from '../../services/auth';
import { Reservas } from '../../services/reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { ReservasSeguras } from '../../services/reservas-seguras';
import { Servicios } from '../../services/servicios';
import { Usuarios } from '../../services/usuarios';
import { Clientes } from '../../services/clientes';
import { Reserva } from '../../models/reserva';
import { Servicio } from '../../models/servicio';
import { formatearFecha } from '../../utils/fechas';
import { contactoDeReserva } from '../../utils/contacto';
import { Icono, NombreIcono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

interface Indicador {
  titulo: string;
  valor: string;
  detalle: string;
  icono: NombreIcono;
}

interface Acceso {
  ruta: string;
  titulo: string;
  texto: string;
  icono: NombreIcono;
}

function fechaLocal(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

// Tablero del administrador: resumen del negocio, agenda del día y accesos a cada CRUD.
@Component({
  selector: 'app-tablero',
  imports: [RouterLink, Icono, Cargando],
  templateUrl: './tablero.html',
  styleUrl: './tablero.css'
})
export class Tablero implements OnInit {
  private auth = inject(AuthService);
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);
  private api = inject(ReservasSeguras);
  private serviciosFirestore = inject(Servicios);
  private usuarios = inject(Usuarios);
  private clientesServicio = inject(Clientes);

  readonly formatearFecha = formatearFecha;
  readonly hoy = fechaLocal(new Date());

  reservas = signal<Reserva[]>([]);
  servicios = signal<Servicio[]>([]);
  perfiles = signal<Record<string, PerfilUsuario>>({});
  totalClientes = signal(0);
  cargando = signal(true);
  procesandoId = signal('');
  mensaje = signal('');
  error = signal('');

  nombre = computed(() => this.auth.perfilActual()?.nombre?.split(' ')[0] ?? '');

  saludo = computed(() => {
    const hora = new Date().getHours();
    return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  });

  private ordenadas = computed(() =>
    [...this.reservas()].sort((a, b) =>
      `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`))
  );

  agendaHoy = computed(() =>
    this.ordenadas().filter(r => r.fecha === this.hoy && r.estado !== 'CANCELADA')
  );

  proximas = computed(() =>
    this.ordenadas()
      .filter(r => r.fecha > this.hoy && r.estado === 'CONFIRMADA')
      .slice(0, 6)
  );

  indicadores = computed<Indicador[]>(() => {
    const reservas = this.reservas();
    const enSieteDias = fechaLocal(new Date(Date.now() + 7 * 86400000));
    const mes = this.hoy.slice(0, 7);

    const hoy = reservas.filter(r => r.fecha === this.hoy && r.estado === 'CONFIRMADA').length;
    const semana = reservas.filter(r => r.fecha > this.hoy && r.fecha <= enSieteDias && r.estado === 'CONFIRMADA').length;
    const delMes = reservas.filter(r => r.fecha.startsWith(mes) && r.estado !== 'CANCELADA');
    const ingresos = delMes.reduce((total, r) => total + (Number(r.precio) || 0), 0);
    const activos = this.servicios().filter(s => s.activo).length;

    return [
      { titulo: 'Citas de hoy', valor: String(hoy), detalle: 'confirmadas', icono: 'calendario' },
      { titulo: 'Próximos 7 días', valor: String(semana), detalle: 'citas por atender', icono: 'reloj' },
      { titulo: 'Clientes', valor: String(this.totalClientes()), detalle: 'con y sin cuenta', icono: 'usuarios' },
      { titulo: 'Este mes', valor: `$${ingresos}`, detalle: `${delMes.length} citas · ${activos} servicio(s) activo(s)`, icono: 'grafico' }
    ];
  });

  readonly accesos: Acceso[] = [
    { ruta: '/admin/agendar', titulo: 'Agendar cita', texto: 'Reserva a nombre de un cliente', icono: 'calendario' },
    { ruta: '/administrar-reservas', titulo: 'Reservas', texto: 'Filtra, cancela o marca atendidas', icono: 'lista' },
    { ruta: '/admin/clientes', titulo: 'Clientes', texto: 'Crea y edita fichas de clientes', icono: 'usuarios' },
    { ruta: '/admin/servicios', titulo: 'Servicios', texto: 'Precios, duración y estado', icono: 'hoja' },
    { ruta: '/admin/disponibilidad', titulo: 'Horarios', texto: 'Días de atención y bloqueos', icono: 'reloj' }
  ];

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');

    // Cada consulta se carga por separado: si una falla, el resto del tablero se muestra igual.
    const [reservas, servicios, perfiles, clientes] = await Promise.allSettled([
      this.reservasFirestore.obtenerReservas(),
      this.serviciosFirestore.obtenerServicios(),
      this.usuarios.obtenerUsuarios(),
      this.clientesServicio.obtenerTodos()
    ]);

    if (reservas.status === 'fulfilled') { this.reservas.set(reservas.value); }
    if (servicios.status === 'fulfilled') { this.servicios.set(servicios.value); }
    if (perfiles.status === 'fulfilled') { this.perfiles.set(perfiles.value); }
    if (clientes.status === 'fulfilled') { this.totalClientes.set(clientes.value.length); }

    const fallidas = [
      reservas.status === 'rejected' ? 'reservas' : '',
      servicios.status === 'rejected' ? 'servicios' : '',
      perfiles.status === 'rejected' || clientes.status === 'rejected' ? 'clientes' : ''
    ].filter(Boolean);

    if (fallidas.length) {
      console.error('Consultas del tablero con error:', { reservas, servicios, perfiles, clientes });
      this.error.set(
        `No se pudieron cargar: ${fallidas.join(', ')}. ` +
        'Revisa que las reglas de Firestore estén publicadas y que tu cuenta sea administradora.'
      );
    }

    this.cargando.set(false);
  }

  contacto(reserva: Reserva) {
    return contactoDeReserva(reserva, this.perfiles());
  }

  nombreServicio(reserva: Reserva): string {
    return this.servicios().find(s => s.id === reserva.servicioId)?.nombre ?? 'Servicio';
  }

  puedeMarcarAtendida(reserva: Reserva): boolean {
    return reserva.estado === 'CONFIRMADA' && !this.reglas.esFutura(reserva.fecha, reserva.horaFin);
  }

  async marcarAtendida(reserva: Reserva): Promise<void> {
    await this.actualizar(reserva, 'ATENDIDA', () =>
      this.reservasFirestore.actualizarEstado(reserva.id!, 'ATENDIDA'));
  }

  async cancelar(reserva: Reserva): Promise<void> {
    if (!confirm(`¿Cancelar la cita de ${this.contacto(reserva).nombre} a las ${reserva.horaInicio}?`)) {
      return;
    }
    await this.actualizar(reserva, 'CANCELADA', () => this.api.cancelar(reserva.id!));
  }

  private async actualizar(
    reserva: Reserva,
    estado: Reserva['estado'],
    operacion: () => Promise<void>
  ): Promise<void> {
    if (!reserva.id) {
      return;
    }

    this.procesandoId.set(reserva.id);
    this.mensaje.set('');
    this.error.set('');

    try {
      await operacion();
      this.reservas.update(lista => lista.map(r => (r.id === reserva.id ? { ...r, estado } : r)));
      this.mensaje.set(estado === 'ATENDIDA' ? 'Cita marcada como atendida.' : 'Cita cancelada. El horario quedó libre.');
    } catch (error) {
      console.error('Error al actualizar la cita:', error);
      this.error.set(error instanceof Error ? error.message : 'No se pudo actualizar la cita.');
    } finally {
      this.procesandoId.set('');
    }
  }
}
