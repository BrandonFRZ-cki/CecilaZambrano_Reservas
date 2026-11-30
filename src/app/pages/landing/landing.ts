import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Servicios } from '../../services/servicios';
import { Disponibilidad } from '../../services/disponibilidad';
import { AuthService } from '../../services/auth';
import { Servicio } from '../../models/servicio';
import { HORARIO_INICIAL, HorarioAtencion } from '../../models/horario';
import { NOMBRES_DIAS } from '../../utils/disponibilidad';
import { Icono, NombreIcono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

interface FilaHorario {
  dias: string;
  horas: string;
}

// Página pública: presenta el negocio, el catálogo real de servicios (Firestore)
// y el horario configurado por el administrador.
@Component({
  selector: 'app-landing',
  imports: [RouterLink, Icono, Cargando],
  templateUrl: './landing.html',
  styleUrl: './landing.css'
})
export class Landing implements OnInit {
  private serviciosFirestore = inject(Servicios);
  private disponibilidad = inject(Disponibilidad);
  private auth = inject(AuthService);

  servicios = signal<Servicio[]>([]);
  horario = signal<HorarioAtencion>(HORARIO_INICIAL);
  cargando = signal(true);

  perfil = this.auth.perfilActual;
  panel = computed(() => (this.auth.esAdmin() ? '/admin' : '/cliente'));

  readonly pasos: { titulo: string; texto: string; icono: NombreIcono }[] = [
    { titulo: 'Crea tu cuenta', texto: 'Con tu teléfono o correo, o reserva sin cuenta.', icono: 'usuario-mas' },
    { titulo: 'Elige día y hora', texto: 'Mira el calendario y escoge el horario que te convenga.', icono: 'calendario' },
    { titulo: 'Relájate', texto: 'Tu cita queda confirmada. Puedes consultarla o cancelarla.', icono: 'hoja' }
  ];

  // Agrupa días consecutivos con el mismo horario: "Lunes a Sábado · 08:00 – 21:00".
  filasHorario = computed<FilaHorario[]>(() => {
    const orden = [1, 2, 3, 4, 5, 6, 0];
    const filas: { desde: number; hasta: number; horas: string }[] = [];

    for (const d of orden) {
      const dia = this.horario()[d];
      const horas = dia?.abierto ? `${dia.inicio} – ${dia.fin}` : 'Cerrado';
      const ultima = filas.at(-1);

      if (ultima && ultima.horas === horas) {
        ultima.hasta = d;
      } else {
        filas.push({ desde: d, hasta: d, horas });
      }
    }

    return filas.map(f => ({
      dias: f.desde === f.hasta ? NOMBRES_DIAS[f.desde] : `${NOMBRES_DIAS[f.desde]} a ${NOMBRES_DIAS[f.hasta]}`,
      horas: f.horas
    }));
  });

  async ngOnInit(): Promise<void> {
    try {
      const [servicios, horario] = await Promise.all([
        this.serviciosFirestore.obtenerActivos(),
        this.disponibilidad.obtenerHorario().catch(() => HORARIO_INICIAL)
      ]);
      this.servicios.set(servicios);
      this.horario.set(horario);
    } catch (error) {
      console.error('Error al cargar el catálogo:', error);
    } finally {
      this.cargando.set(false);
    }
  }
}
