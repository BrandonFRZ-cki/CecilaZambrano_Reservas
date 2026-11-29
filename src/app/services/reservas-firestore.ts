import { Injectable } from '@angular/core';

import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';

import { db } from '../firebase';
import { Reserva } from '../models/reserva';
import { HorarioOcupado } from '../models/horario';

@Injectable({
  providedIn: 'root'
})
export class ReservasFirestore {

  // Referencias a las colecciones.
  private reservasRef = collection(db, 'reservas');
  private ocupadosRef = collection(db, 'horariosOcupados');

  // Obtiene todas las reservas.
  // Solo debe utilizarse con permisos administrativos.
  async obtenerReservas(): Promise<Reserva[]> {
    const resultado = await getDocs(this.reservasRef);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Reserva));
  }

  // Obtiene solo las reservas del cliente indicado.
  // Las reglas de Firestore exigen que clienteId sea el usuario actual.
  async obtenerReservasDeCliente(clienteId: string): Promise<Reserva[]> {
    const consulta = query(
      this.reservasRef,
      where('clienteId', '==', clienteId)
    );

    const resultado = await getDocs(consulta);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Reserva));
  }

  // Obtiene los horarios ocupados de un recurso en una fecha.
  // No contiene datos de clientes, por eso cualquiera puede leerlos.
  async obtenerHorariosOcupados(
    fecha: string,
    recursoId: string
  ): Promise<HorarioOcupado[]> {
    const consulta = query(
      this.ocupadosRef,
      where('fecha', '==', fecha),
      where('recursoId', '==', recursoId)
    );

    const resultado = await getDocs(consulta);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as HorarioOcupado));
  }

  // Crea la reserva y su horario ocupado en una sola operación (batch):
  // se guardan los dos documentos o ninguno.
  async crearReserva(
    reserva: Omit<Reserva, 'id'>
  ): Promise<string> {
    const reservaRef = doc(this.reservasRef);
    const ocupadoRef = doc(db, 'horariosOcupados', reservaRef.id);

    const ocupado: HorarioOcupado = {
      recursoId: reserva.recursoId,
      fecha: reserva.fecha,
      horaInicio: reserva.horaInicio,
      horaFin: reserva.horaFin
    };

    const lote = writeBatch(db);
    lote.set(reservaRef, reserva);
    lote.set(ocupadoRef, ocupado);
    await lote.commit();

    return reservaRef.id;
  }

  // Guarda un documento de reserva en Firestore sin registrar el horario ocupado.
  // Se conserva por compatibilidad; para el flujo de cliente usar crearReserva().
  async guardarReserva(
    reserva: Omit<Reserva, 'id'>
  ): Promise<string> {

    const resultado = await addDoc(
      this.reservasRef,
      reserva
    );

    return resultado.id;
  }

  // Actualiza el estado de una reserva existente.
  // Requiere permisos autorizados en Firestore.
  async actualizarEstado(
    reservaId: string,
    estado: Reserva['estado']
  ): Promise<void> {

    if (!reservaId.trim()) {
      throw new Error('El ID de la reserva es obligatorio');
    }

    const referencia = doc(db, 'reservas', reservaId);

    await updateDoc(referencia, { estado });
  }

  // Cancela una reserva sin eliminar su historial
  // y libera el horario borrando su documento de horario ocupado.
  async cancelarReserva(
    reservaId: string
  ): Promise<void> {

    if (!reservaId.trim()) {
      throw new Error('El ID de la reserva es obligatorio');
    }

    const lote = writeBatch(db);
    lote.update(doc(db, 'reservas', reservaId), { estado: 'CANCELADA' });
    lote.delete(doc(db, 'horariosOcupados', reservaId));
    await lote.commit();
  }

  // Obtiene las reservas de una fecha.
  // Solo para administración: incluye reservas de todos los clientes.
  async obtenerReservasPorFecha(
    fecha: string
  ): Promise<Reserva[]> {

    const consulta = query(
      this.reservasRef,
      where('fecha', '==', fecha)
    );

    const resultado = await getDocs(consulta);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Reserva));
  }
}
