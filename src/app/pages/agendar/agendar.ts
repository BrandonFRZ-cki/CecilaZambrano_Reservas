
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
import { ReservasApi } from '../../services/reservas-api';
import { Servicios } from '../../services/servicios';
import { Clientes } from '../../services/clientes';
import { ClienteSeleccionable } from '../../models/cliente';
import { formatearFecha } from '../../utils/fechas';

import { Servicio } from '../../models/servicio';
import { Reserva } from '../../models/reserva';

import {
  HORARIO_INICIAL,
  INTERVALO_MINUTOS,
  RECURSO_PRINCIPAL
} from '../../models/horario';

type Modalidad = Reserva['modalidad'];

@Component({
  selector: 'app-agendar',
  imports: [RouterLink],
  templateUrl: './agendar.html',
  styleUrl: './agendar.css'
})
export class Agendar implements OnInit {

  private authServicio = inject(AuthService);
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);
  private api = inject(ReservasApi);
  private serviciosFirestore = inject(Servicios);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  private clientesServicio = inject(Clientes);

  readonly rutaInvitado =
    this.router.url.startsWith('/agendar-invitado');

  // El administrador agenda a nombre de un cliente (con cuenta o ficha).
  readonly modoAdmin =
    this.router.url.startsWith('/admin/agendar');

  clientes = signal<ClienteSeleccionable[]>([]);
  cliente = signal<ClienteSeleccionable | null>(null);

  // Datos cargados.
  servicios = signal<Servicio[]>([]);
  horarios = signal<string[]>([]);

  // Selección.
  servicioId = signal('');
  modalidad = signal<Modalidad>('CONSULTORIO');
  fecha = signal('');
  hora = signal('');

  // Información del invitado.
  invitadoNombre = signal('');
  invitadoTelefono = signal('');

  // Estado.
  cargandoServicios = signal(true);
  cargandoHorarios = signal(false);
  guardando = signal(false);
  error = signal('');
  mensajeExito = signal('');

  readonly hoy = this.aFechaLocal(new Date());
  readonly formatearFecha = formatearFecha;

  servicio = computed(() =>
    this.servicios().find(
      s => s.id === this.servicioId()
    ) ?? null
  );

  horaFin = computed(() => {
    const servicio = this.servicio();

    return servicio && this.hora()
      ? this.reglas.calcularHoraFin(
          this.hora(),
          servicio.duracionMinutos
        )
      : '';
  });

  precio = computed(() => {
    const servicio = this.servicio();

    return servicio
      ? this.reglas.calcularPrecio(
          servicio,
          this.modalidad()
        )
      : 0;
  });

  async ngOnInit(): Promise<void> {
    if (this.modoAdmin) {
      await this.cargarClientes();
    }

    try {
      const todos =
        await this.serviciosFirestore.obtenerServicios();

      this.servicios.set(
        todos.filter(s => s.activo)
      );
    } catch (error) {
      console.error(error);

      this.error.set(
        'No se pudieron cargar los servicios.'
      );
    } finally {
      this.cargandoServicios.set(false);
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

  // Limpia la selección para agendar otra cita (modo admin).
  nuevaCita(): void {
    this.mensajeExito.set('');
    this.hora.set('');
    this.cargarHorarios();
  }

  async elegirServicio(id: string): Promise<void> {
    this.servicioId.set(id);
    await this.cargarHorarios();
  }

  elegirModalidad(valor: string): void {
    this.modalidad.set(valor as Modalidad);
  }

  async elegirFecha(valor: string): Promise<void> {
    this.fecha.set(valor);
    await this.cargarHorarios();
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
      const disponibles = await this.calcularDisponibles(
        servicio,
        this.fecha()
      );

      this.horarios.set(disponibles);
    } catch (error) {
      console.error(error);

      this.error.set(
        'No se pudo consultar la disponibilidad.'
      );
    } finally {
      this.cargandoHorarios.set(false);
    }
  }

  private async calcularDisponibles(
    servicio: Servicio,
    fecha: string
  ): Promise<string[]> {

    const ocupados =
      await this.reservasFirestore.obtenerHorariosOcupados(
        fecha,
        RECURSO_PRINCIPAL
      );

    return this.reglas.generarHorariosDisponibles(
      fecha,
      servicio.duracionMinutos,
      RECURSO_PRINCIPAL,
      HORARIO_INICIAL,
      [],
      ocupados,
      INTERVALO_MINUTOS
    );
  }

  async confirmar(): Promise<void> {
    const servicio = this.servicio();

    if (
      !servicio?.id ||
      !this.fecha() ||
      !this.hora()
    ) {
      this.error.set(
        'Selecciona servicio, fecha y hora.'
      );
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
      this.error.set(
        'Escribe tu nombre y teléfono para la reserva.'
      );
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    try {
      // Nunca sustituir una sesión normal
      // por una cuenta anónima.
      if (this.rutaInvitado && !auth.currentUser) {
        await signInAnonymously(auth);
      }

      if (!this.authServicio.uidActual()) {
        await this.router.navigateByUrl('/login');
        return;
      }

      // Reconsultar para actualizar la interfaz.
      // La protección definitiva ocurre en la API.
      const disponibles = await this.calcularDisponibles(
        servicio,
        this.fecha()
      );

      if (!disponibles.includes(this.hora())) {
        this.horarios.set(disponibles);
        this.hora.set('');

        throw new Error(
          'El horario ya no está disponible. Elige otro.'
        );
      }

      await this.api.crear({
        servicioId: servicio.id,
        fecha: this.fecha(),
        horaInicio: this.hora(),
        modalidad: this.modalidad(),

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
        this.mensajeExito.set(
          `Cita confirmada para ${this.cliente()!.nombre} ${cuando}.`
        );
      } else if (auth.currentUser?.isAnonymous) {
        this.mensajeExito.set(
          `${mensaje} Si hay algún cambio, te contactaremos al ` +
          `${this.invitadoTelefono().trim()}.`
        );
      } else {
        await this.router.navigateByUrl(
          '/mis-reservas',
          {
            state: { mensaje }
          }
        );
      }

    } catch (error) {
      this.error.set(
        error instanceof Error
          ? error.message
          : 'No se pudo guardar la reserva.'
      );
    } finally {
      this.guardando.set(false);
    }
  }

  private aFechaLocal(fecha: Date): string {
    const mes = String(
      fecha.getMonth() + 1
    ).padStart(2, '0');

    const dia = String(
      fecha.getDate()
    ).padStart(2, '0');

    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
