import { Component, computed, input, output, signal } from '@angular/core';

import { Icono } from '../icono/icono';

interface DiaCalendario {
  fecha: string;      // "YYYY-MM-DD"
  numero: number;
  deshabilitado: boolean;
  hoy: boolean;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function aTexto(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

// Calendario mensual grande. Marca los días no disponibles
// (pasados, cerrados o bloqueados) y emite el día elegido.
@Component({
  selector: 'app-calendario',
  imports: [Icono],
  templateUrl: './calendario.html',
  styleUrl: './calendario.css'
})
export class Calendario {
  seleccionada = input<string | null>(null);
  minimo = input.required<string>();
  // Meses hacia adelante que se pueden ver.
  mesesMaximos = input(3);
  diaCerrado = input<(fecha: string) => boolean>(() => false);

  elegir = output<string>();

  readonly diasSemana = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

  private desplazamiento = signal(0);

  private mesBase = computed(() => {
    const [a, m] = this.minimo().split('-').map(Number);
    return new Date(a, m - 1, 1);
  });

  mesVisible = computed(() => {
    const base = this.mesBase();
    return new Date(base.getFullYear(), base.getMonth() + this.desplazamiento(), 1);
  });

  titulo = computed(() => {
    const mes = this.mesVisible();
    return `${MESES[mes.getMonth()]} ${mes.getFullYear()}`;
  });

  puedeRetroceder = computed(() => this.desplazamiento() > 0);
  puedeAvanzar = computed(() => this.desplazamiento() < this.mesesMaximos() - 1);

  // Celdas vacías al inicio para que el mes empiece en su día de la semana (lunes primero).
  espaciosIniciales = computed(() => {
    const primerDia = this.mesVisible().getDay();
    return Array.from({ length: (primerDia + 6) % 7 });
  });

  dias = computed<DiaCalendario[]>(() => {
    const mes = this.mesVisible();
    const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
    const hoy = aTexto(new Date());
    const minimo = this.minimo();
    const cerrado = this.diaCerrado();

    return Array.from({ length: total }, (_, i) => {
      const fecha = aTexto(new Date(mes.getFullYear(), mes.getMonth(), i + 1));
      return {
        fecha,
        numero: i + 1,
        hoy: fecha === hoy,
        deshabilitado: fecha < minimo || cerrado(fecha)
      };
    });
  });

  mover(pasos: number): void {
    this.desplazamiento.update(v => Math.min(Math.max(v + pasos, 0), this.mesesMaximos() - 1));
  }

  etiqueta(dia: DiaCalendario): string {
    const fecha = new Date(`${dia.fecha}T12:00:00`);
    const texto = fecha.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
    return dia.deshabilitado ? `${texto}, no disponible` : texto;
  }
}
