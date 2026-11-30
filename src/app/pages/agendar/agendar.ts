import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { signInAnonymously } from 'firebase/auth';

import { auth } from '../../firebase';
import { AuthService } from '../../services/auth';
import { Reservas } from '../../services/reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { ReservasSeguras } from '../../services/reservas-seguras';
import { Servicios } from '../../services/servicios';
import { Clientes } from '../../services/clientes';
import { Disponibilidad } from '../../services/disponibilidad';
import { ClienteSeleccionable } from '../../models/cliente';
import { formatearFecha } from '../../utils/fechas';
import { diaCerrado } from '../../utils/disponibilidad';

import { Servicio } from '../../models/servicio';
import { Reserva } from '../../models/reserva';

import {
  Bloqueo,
  HORARIO_INICIAL,
  HorarioAtencion,
  INTERVALO_MINUTOS,
  RECURSO_PRINCIPAL
} from '../../models/horario';

import { Icono, NombreIcono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';
import { Calendario } from '../../shared/calendario/calendario';

type Modalidad = Reserva['modalidad'];

interface GrupoHoras {
  titulo: string;
  icono: NombreIcono;
  horas: string[];
}

// Flujo de reserva paso a paso:
// (cliente, solo admin) → (servicio, si hay más de uno) → modalidad → día en calendario → hora → confirmar.
// Se usa en tres rutas: /agendar (cliente), /agendar-invitado (sin cuenta) y /admin/agendar.
@Component({
  selector: 'app-agendar',
  imports: [RouterLink, Icono, Cargando, Calendario],
  templateUrl: './agendar.html',
  styleUrl: './agendar.css'
})
export class Agendar implements OnInit {

  private authServicio = inject(AuthService);
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);
  private api = inject(ReservasSeguras);
  private serviciosFirestore = inject(Servicios);
  private disponibilidad = inject(Disponibilidad);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  private clientesServicio = inject(Clientes);

  readonly rutaInvitado =
    this.router.url.startsWith('/agendar-invitado');

  // El administrador agenda a nombre de un cliente (con cuenta o ficha).
  readonly modoAdmin =
    this.router.url.startsWith('/admin/agendar');

  readonly formatearFecha = formatearFecha;
  readonly hoy = this.aFechaLocal(new Date());

  clientes = signal<ClienteSeleccionable[]>([]);
  cliente = signal<ClienteSeleccionable | null>(null);

  // Datos cargados.
  servicios = signal<Servicio[]>([]);
  horarios = signal<string[]>([]);
  horarioAtencion = signal<HorarioAtencion>(HORARIO_INICIAL);
  bloqueos = signal<Bloqueo[]>([]);

  // Selección.
  servicioId = signal('');
  modalidad = signal<Modalidad | null>(null);
  fecha = signal('');
  hora = signal('');

  // Información del invitado.
  invitadoNombre = signal('');
  invitadoTelefono = signal('');

  // Estado.
  cargandoInicial = signal(true);
  cargandoHorarios = signal(false);
  guardando = signal(false);
  error = signal('');
  mensajeExito = signal('');

  servicio = computed(() =>
    this.servicios().find(s => s.id === this.servicioId()) ?? null
  );

  // Con un solo servicio activo no hace falta elegirlo.
  unSoloServicio = computed(() => this.servicios().length === 1);

  // Función que el calendario usa para apagar días cerrados o bloqueados.
  diaNoDisponible = computed(() => {
    const horario = this.horarioAtencion();
    const bloqueos = this.bloqueos();
    return (fecha: string) => diaCerrado(fecha, horario, bloqueos);
  });

  horaFin = computed(() => {
    const servicio = this.servicio();
    return servicio && this.hora()
      ? this.reglas.calcularHoraFin(this.hora(), servicio.duracionMinutos)
      : '';
  });

  precio = computed(() => {
    const servicio = this.servicio();
    const modalidad = this.modalidad();
    return servicio && modalidad ? this.reglas.calcularPrecio(servicio, modalidad) : 0;
  });

  // Horas agrupadas por momento del día.
  gruposHoras = computed<GrupoHoras[]>(() => {
    const horas = this.horarios();
    const grupos: GrupoHoras[] = [
      { titulo: 'Mañana', icono: 'sol', horas: horas.filter(h => h < '12:00') },
      { titulo: 'Tarde', icono: 'atardecer', horas: horas.filter(h => h >= '12:00' && h < '18:00') },
      { titulo: 'Noche', icono: 'luna', horas: horas.filter(h => h >= '18:00') }
    ];
    return grupos.filter(g => g.horas.length > 0);
  });

  // Indicador de pasos (cuál está activo y cuáles ya se completaron).
  pasos = computed(() => {
    const lista: { texto: string; listo: boolean }[] = [];

    if (this.modoAdmin) {
      lista.push({ texto: 'Cliente', listo: !!this.cliente() });
    }
    if (!this.unSoloServicio()) {
      lista.push({ texto: 'Servicio', listo: !!this.servicio() });
    }

    lista.push(
      { texto: 'Modalidad', listo: !!this.modalidad() },
      { texto: 'Día', listo: !!this.fecha() },
      { texto: 'Hora', listo: !!this.hora() },
      { texto: 'Confirmar', listo: !!this.mensajeExito() }
    );

    return lista;
  });

  pasoActual = computed(() => this.pasos().findIndex(p => !p.listo));

  // Se muestra el siguiente paso solo cuando el anterior está completo.
  verServicios = computed(() => !this.modoAdmin || !!this.cliente());
  verModalidad = computed(() => this.verServicios() && !!this.servicio());
  verCalendario = computed(() => this.verModalidad() && !!this.modalidad());

  async ngOnInit(): Promise<void> {
    try {
      const [servicios, horario, bloqueos] = await Promise.all([
        this.serviciosFirestore.obtenerActivos(),
        this.disponibilidad.obtenerHorario().catch(() => HORARIO_INICIAL),
        this.disponibilidad.obtenerBloqueos(this.hoy).catch(() => [] as Bloqueo[]),
        this.modoAdmin ? this.cargarClientes() : Promise.resolve()
      ]);

      this.servicios.set(servicios);
      this.horarioAtencion.set(horario);
      this.bloqueos.set(bloqueos);

      if (servicios.length === 1) {
        this.servicioId.set(servicios[0].id!);
      }
    } catch (error) {
      console.error(error);
      this.error.set('No se pudieron cargar los servicios.');
    } finally {
      this.cargandoInicial.set(false);
    }
  }

  // Carga los clientes y preselecciona el que viene en la URL
  // (?tipo=FICHA&cliente=ID desde la pantalla de Clientes).
  private async cargarClientes(): Promise<void> {
    try {
      const lista = await this.clientesServicio.obtenerTodos();
      this.clientes.set(lista);

      const parametros = this.ruta.snapshot.queryParamMap;
      const tipo = parametros.get('tipo');
      const id = parametros.get('cliente');

      this.cliente.set(lista.find(c => c.tipo === tipo && c.id === id) ?? null);
    } catch (error) {
      console.error(error);
      this.error.set('No se pudieron cargar los clientes.');
    }
  }

  elegirCliente(clave: string): void {
    this.cliente.set(
      this.clientes().find(c => `${c.tipo}:${c.id}` === clave) ?? null
    );
    this.error.set('');
  }

  // Limpia la selección para agendar otra cita.
  nuevaCita(): void {
    this.mensajeExito.set('');
    this.fecha.set('');
    this.hora.set('');
    this.horarios.set([]);
  }

  async elegirServicio(id: string): Promise<void> {
    this.servicioId.set(id);
    await this.cargarHorarios();
  }

  elegirModalidad(valor: Modalidad): void {
    this.modalidad.set(valor);
    this.error.set('');
  }

  async elegirFecha(valor: string): Promise<void> {
    this.fecha.set(valor);
    await this.cargarHorarios();
  }

  // Vuelve del detalle de horas al calendario del mes.
  cambiarDia(): void {
    this.fecha.set('');
    this.hora.set('');
    this.horarios.set([]);
  }

  elegirHora(valor: string): void {
    this.hora.set(valor);
    this.error.set('');
  }

  private async cargarHorarios(): Promise<void> {
    this.hora.set('');
    this.horarios.set([]);
    this.error.set('');

    const servicio = this.servicio();

    if (!servicio || !this.fecha()) {
      return;
    }

    this.cargandoHorarios.set(true);

    try {
      this.horarios.set(await this.calcularDisponibles(servicio, this.fecha()));
    } catch (error) {
      console.error(error);
      this.error.set('No se pudo consultar la disponibilidad.');
    } finally {
      this.cargandoHorarios.set(false);
    }
  }

  private async calcularDisponibles(
    servicio: Servicio,
    fecha: string
  ): Promise<string[]> {

    const ocupados =
      await this.reservasFirestore.obtenerHorariosOcupados(fecha, RECURSO_PRINCIPAL);

    return this.reglas.generarHorariosDisponibles(
      fecha,
      servicio.duracionMinutos,
      RECURSO_PRINCIPAL,
      this.horarioAtencion(),
      this.bloqueos(),
      ocupados,
      INTERVALO_MINUTOS
    );
  }

  async confirmar(): Promise<void> {
    const servicio = this.servicio();
    const modalidad = this.modalidad();

    if (!servicio?.id || !modalidad || !this.fecha() || !this.hora()) {
      this.error.set('Selecciona modalidad, día y hora.');
      return;
    }

    if (this.guardando()) {
      return;
    }

    if (this.modoAdmin && !this.cliente()) {
      this.error.set('Elige el cliente para la cita.');
      return;
    }

    const usuario = auth.currentUser;
    const requiereContacto =
      this.rutaInvitado &&
      (!usuario || usuario.isAnonymous);

    if (
      requiereContacto &&
      (
        this.invitadoNombre().trim().length < 3 ||
        this.invitadoTelefono().trim().length < 7
      )
    ) {
      this.error.set('Escribe tu nombre y teléfono para la reserva.');
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    try {
      // Nunca sustituir una sesión normal por una cuenta anónima.
      if (this.rutaInvitado && !auth.currentUser) {
        await signInAnonymously(auth);
      }

      if (!this.authServicio.uidActual()) {
        await this.router.navigateByUrl('/login');
        return;
      }

      // Reconsultar para actualizar la interfaz.
      // La protección definitiva es la transacción con bloques y las reglas de Firestore.
      const disponibles = await this.calcularDisponibles(servicio, this.fecha());

      if (!disponibles.includes(this.hora())) {
        this.horarios.set(disponibles);
        this.hora.set('');
        throw new Error('El horario ya no está disponible. Elige otro.');
      }

      await this.api.crear({
        servicioId: servicio.id,
        fecha: this.fecha(),
        horaInicio: this.hora(),
        modalidad,

        ...(this.modoAdmin && this.cliente()
          ? { paraTipo: this.cliente()!.tipo, paraId: this.cliente()!.id }
          : {}),

        ...(auth.currentUser?.isAnonymous
          ? {
              invitadoNombre: this.invitadoNombre().trim(),
              invitadoTelefono: this.invitadoTelefono().trim()
            }
          : {})
      });

      // Mensajes sin códigos internos: solo fecha y hora legibles.
      const cuando = `el ${formatearFecha(this.fecha())} a las ${this.hora()}`;
      const mensaje = `Tu cita quedó confirmada para ${cuando}.`;

      if (this.modoAdmin) {
        this.mensajeExito.set(`Cita confirmada para ${this.cliente()!.nombre} ${cuando}.`);
      } else if (auth.currentUser?.isAnonymous) {
        this.mensajeExito.set(
          `${mensaje} Si hay algún cambio, te contactaremos al ${this.invitadoTelefono().trim()}.`
        );
      } else {
        await this.router.navigateByUrl('/mis-reservas', { state: { mensaje } });
      }

    } catch (error) {
      this.error.set(
        error instanceof Error ? error.message : 'No se pudo guardar la reserva.'
      );
    } finally {
      this.guardando.set(false);
    }
  }

  private aFechaLocal(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
