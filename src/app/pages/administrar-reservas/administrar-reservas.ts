
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Reserva } from '../../models/reserva';

@Component({
  selector: 'app-administrar-reservas',
  imports: [FormsModule],
  templateUrl: './administrar-reservas.html',
  styleUrl: './administrar-reservas.css'
})
export class AdministrarReservas {

  reservas: Reserva[] = [];

  fecha = '';
  horaInicio = '10:00';
  modalidad: 'CONSULTORIO' | 'DOMICILIO' = 'CONSULTORIO';
  mensaje = '';

  // Calcular automáticamente la hora de finalización.
  calcularHoraFin(): string {
    if (!this.horaInicio) {
      return '';
    }

    const [horas, minutos] = this.horaInicio.split(':').map(Number);

    if (
      !Number.isInteger(horas) ||
      !Number.isInteger(minutos) ||
      horas < 0 || horas > 23 ||
      minutos < 0 || minutos > 59
    ) {
      return '';
    }

    const total = horas * 60 + minutos + 60;

    if (total >= 1440) {
      return '';
    }

    const horaFin = Math.floor(total / 60);
    const minutoFin = total % 60;

    return `${String(horaFin).padStart(2, '0')}:${String(minutoFin).padStart(2, '0')}`;
  }

  // Crear una reserva de demostración.
  crearReserva(): void {

    if (!this.fecha || !this.horaInicio) {
      this.mensaje = 'Completa la fecha y la hora.';
      return;
    }

    // Permitir únicamente intervalos de 15 minutos.
    const minutosInicio = Number(this.horaInicio.split(':')[1]);

    if (!Number.isInteger(minutosInicio) || minutosInicio % 15 !== 0) {
      this.mensaje = 'Selecciona una hora en intervalos de 15 minutos.';
      return;
    }

    const horaFin = this.calcularHoraFin();

    if (!horaFin) {
      this.mensaje = 'La hora de finalización no es válida.';
      return;
    }

    // Verificar que la cita no esté en el pasado.
    if (new Date(`${this.fecha}T${this.horaInicio}:00`) <= new Date()) {
      this.mensaje = 'Selecciona una fecha y hora futuras.';
      return;
    }

    // Horario inicial: lunes a sábado, de 08:00 a 21:00.
    const diaSemana = new Date(`${this.fecha}T00:00:00`).getDay();

    if (
      diaSemana === 0 ||
      this.horaInicio < '08:00' ||
      horaFin > '21:00'
    ) {
      this.mensaje = 'El horario de atención es de lunes a sábado, de 08:00 a 21:00.';
      return;
    }

    const nuevaReserva: Reserva = {
      id: crypto.randomUUID(),
      clienteId: 'cliente-demostracion',
      servicioId: 'servicio-demostracion',
      recursoId: 'cecilia',
      fecha: this.fecha,
      horaInicio: this.horaInicio,
      horaFin,
      modalidad: this.modalidad,
      precio: this.modalidad === 'CONSULTORIO' ? 25 : 30,
      estado: 'CONFIRMADA'
    };

    // Evitar reservas superpuestas.
    const ocupada = this.reservas.some(reserva =>
      reserva.fecha === nuevaReserva.fecha &&
      reserva.estado !== 'CANCELADA' &&
      nuevaReserva.horaInicio < reserva.horaFin &&
      nuevaReserva.horaFin > reserva.horaInicio
    );

    if (ocupada) {
      this.mensaje = 'Ese horario ya tiene una reserva.';
      return;
    }

    this.reservas.push(nuevaReserva);
    this.mensaje = 'Reserva creada correctamente en la demostración.';
  }

  // Marcar una reserva como atendida.
  actualizarEstado(reserva: Reserva): void {
    if (reserva.estado !== 'CONFIRMADA') {
      return;
    }

    reserva.estado = 'ATENDIDA';
    this.mensaje = 'Estado actualizado en la demostración.';
  }

  // Cancelar una reserva.
  cancelarReserva(reserva: Reserva): void {
    if (reserva.estado !== 'CONFIRMADA') {
      return;
    }

    reserva.estado = 'CANCELADA';
    this.mensaje = 'Reserva cancelada en la demostración.';
  }
}
