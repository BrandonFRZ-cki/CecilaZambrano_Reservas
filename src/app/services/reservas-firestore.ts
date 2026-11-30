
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

  // Referencias a las colecciones de Firestore.
  private reservasRef = collection(db, 'reservas');
  private ocupadosRef = collection(db, 'horariosOcupados');

  // =====================================================
  // 1. CONSULTAR TODAS LAS RESERVAS
  // =====================================================

  // Solo para administradores.
  async obtenerReservas(): Promise<Reserva[]> {
    const resultado = await getDocs(this.reservasRef);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Reserva));
  }

  // =====================================================
  // 2. OBTENER OCUPACIONES PARA AUDITORÍA (NUEVO)
  // =====================================================

  // Recupera todas las ocupaciones del sistema anterior.
  // No crea, modifica ni elimina documentos.
  async obtenerOcupacionesParaAuditoria(): Promise<HorarioOcupado[]> {

    const resultado = await getDocs(this.ocupadosRef);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as HorarioOcupado));
  }

  // =====================================================
  // 3. CONSULTAR RESERVAS DE UN CLIENTE
  // =====================================================

  async obtenerReservasDeCliente(
    clienteId: string
  ): Promise<Reserva[]> {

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

  // =====================================================
  // 4. CONSULTAR HORARIOS OCUPADOS
  // =====================================================

  // Combina los horarios del sistema anterior
  // con los bloques de 15 minutos del sistema nuevo.
  async obtenerHorariosOcupados(
    fecha: string,
    recursoId: string
  ): Promise<HorarioOcupado[]> {

    const consultaAnterior = query(
      this.ocupadosRef,
      where('fecha', '==', fecha),
      where('recursoId', '==', recursoId)
    );

    const consultaNueva = query(
      collection(db, 'bloquesOcupados'),
      where('fecha', '==', fecha),
      where('recursoId', '==', recursoId)
    );

    const [anteriores, nuevos] = await Promise.all([
      getDocs(consultaAnterior),
      getDocs(consultaNueva)
    ]);

    const horariosAnteriores: HorarioOcupado[] =
      anteriores.docs.map(documento => ({
        ...documento.data(),
        id: documento.id
      } as HorarioOcupado));

    const bloquesNuevos: HorarioOcupado[] =
      nuevos.docs.map(documento => {

        const datos = documento.data();
        const inicio = datos['horaInicio'] as string;

        const [horas, minutos] = inicio
          .split(':')
          .map(Number);

        const fin = horas * 60 + minutos + 15;

        const horaFin =
          `${String(Math.floor(fin / 60)).padStart(2, '0')}:` +
          `${String(fin % 60).padStart(2, '0')}`;

        return {
          id: documento.id,
          recursoId,
          fecha,
          horaInicio: inicio,
          horaFin
        };
      });

    return [...horariosAnteriores, ...bloquesNuevos];
  }

  // =====================================================
  // 5. CREAR RESERVA - SISTEMA ANTERIOR
  // =====================================================

  // Se conserva temporalmente para compatibilidad.
  async crearReserva(
    reserva: Omit<Reserva, 'id'>
  ): Promise<string> {

    const reservaRef = doc(this.reservasRef);

    const ocupadoRef = doc(
      db,
      'horariosOcupados',
      reservaRef.id
    );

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

  // =====================================================
  // 6. GUARDAR RESERVA
  // =====================================================

  // Método antiguo conservado por compatibilidad.
  // No utilizar para confirmar nuevas reservas.
  async guardarReserva(
    reserva: Omit<Reserva, 'id'>
  ): Promise<string> {

    const resultado = await addDoc(
      this.reservasRef,
      reserva
    );

    return resultado.id;
  }

  // =====================================================
  // 7. ACTUALIZAR ESTADO
  // =====================================================

  async actualizarEstado(
    reservaId: string,
    estado: Reserva['estado']
  ): Promise<void> {

    if (!reservaId.trim()) {
      throw new Error(
        'El ID de la reserva es obligatorio'
      );
    }

    const referencia = doc(
      db,
      'reservas',
      reservaId
    );

    await updateDoc(referencia, { estado });
  }

  // =====================================================
  // 8. CANCELAR RESERVA - SISTEMA ANTERIOR
  // =====================================================

  async cancelarReserva(
    reservaId: string
  ): Promise<void> {

    if (!reservaId.trim()) {
      throw new Error(
        'El ID de la reserva es obligatorio'
      );
    }

    const lote = writeBatch(db);

    lote.update(
      doc(db, 'reservas', reservaId),
      { estado: 'CANCELADA' }
    );

    lote.delete(
      doc(db, 'horariosOcupados', reservaId)
    );

    await lote.commit();
  }

  // =====================================================
  // 9. CONSULTAR RESERVAS POR FECHA
  // =====================================================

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

  // La creación y cancelación seguras (transacciones con bloques de 15 minutos)
  // están en services/reservas-seguras.ts.
}
