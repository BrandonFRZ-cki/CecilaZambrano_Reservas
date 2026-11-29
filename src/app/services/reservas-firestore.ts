
import { Injectable } from '@angular/core';

import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where
} from 'firebase/firestore';


import { db } from '../firebase';
import { Reserva } from '../models/reserva';

@Injectable({
  providedIn: 'root'
})
export class ReservasFirestore {

  // Referencia a la colección de reservas.
  private reservasRef = collection(db, 'reservas');

  // Obtiene todas las reservas.
  // Solo debe utilizarse con permisos administrativos.
  async obtenerReservas(): Promise<Reserva[]> {
    const resultado = await getDocs(this.reservasRef);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Reserva));
  }


  // Guarda un documento de reserva en Firestore.
  // No comprueba conflictos de horarios de forma atómica.
  // Su uso quedará restringido hasta implementar
  // la confirmación segura de citas en el backend.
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

  // Cancela una reserva sin eliminar su historial.
  async cancelarReserva(
    reservaId: string
  ): Promise<void> {

    await this.actualizarEstado(reservaId, 'CANCELADA');
  }



  // Obtiene las reservas de una fecha.
  // Requiere permisos de lectura apropiados.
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
