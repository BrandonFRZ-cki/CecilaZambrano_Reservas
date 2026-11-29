
import { Injectable } from '@angular/core';
import { generarBloques } from '../utils/bloques-horarios';

import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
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

  // =====================================================
  // 10. CREAR RESERVA SEGURA
  // =====================================================

  // Método preparado para el nuevo sistema.
  // Aún requiere integrar reglas y migrar ocupaciones.
  async crearReservaSegura(
    reserva: Omit<Reserva, 'id'>
  ): Promise<string> {

    const duracion =
      this.aMinutos(reserva.horaFin) -
      this.aMinutos(reserva.horaInicio);

    const bloques = generarBloques(
      reserva.recursoId,
      reserva.fecha,
      reserva.horaInicio,
      duracion
    );

    const reservaRef = doc(this.reservasRef);

    const referencias = bloques.map(id =>
      doc(db, 'bloquesOcupados', id)
    );

    await runTransaction(db, async transaccion => {

      const documentos = [];

      // Primero consultar los bloques.
      for (const referencia of referencias) {
        documentos.push(
          await transaccion.get(referencia)
        );
      }

      if (documentos.some(documento => documento.exists())) {
        throw new Error('HORARIO_OCUPADO');
      }

      // Registrar la reserva.
      transaccion.set(reservaRef, reserva);

      // Ocupar los bloques.
      referencias.forEach(referencia => {

        const horaInicio =
          referencia.id.slice(-4, -2) +
          ':' +
          referencia.id.slice(-2);

        transaccion.set(referencia, {
          reservaId: reservaRef.id,
          recursoId: reserva.recursoId,
          fecha: reserva.fecha,
          horaInicio
        });

      });
    });

    return reservaRef.id;
  }

  // =====================================================
  // 11. CANCELAR RESERVA SEGURA
  // =====================================================

  async cancelarReservaSegura(
    reservaId: string
  ): Promise<void> {

    if (!reservaId.trim()) {
      throw new Error(
        'El ID de la reserva es obligatorio'
      );
    }

    const reservaRef = doc(
      db,
      'reservas',
      reservaId
    );

    await runTransaction(db, async transaccion => {

      const snapshot = await transaccion.get(
        reservaRef
      );

      if (!snapshot.exists()) {
        throw new Error('RESERVA_NO_EXISTE');
      }

      const reserva = snapshot.data() as Reserva;

      if (reserva.estado !== 'CONFIRMADA') {
        throw new Error('RESERVA_NO_CONFIRMADA');
      }

      const duracion =
        this.aMinutos(reserva.horaFin) -
        this.aMinutos(reserva.horaInicio);

      const bloques = generarBloques(
        reserva.recursoId,
        reserva.fecha,
        reserva.horaInicio,
        duracion
      );

      const referencias = bloques.map(id =>
        doc(db, 'bloquesOcupados', id)
      );

      const documentos = [];

      // Leer los bloques antes de escribir.
      for (const referencia of referencias) {
        documentos.push(
          await transaccion.get(referencia)
        );
      }

      const sonValidos = documentos.every(
        documento =>
          documento.exists() &&
          documento.data()['reservaId'] === reservaId
      );

      if (!sonValidos) {
        throw new Error('BLOQUES_INCONSISTENTES');
      }

      // Mantener el historial.
      transaccion.update(reservaRef, {
        estado: 'CANCELADA'
      });

      // Liberar bloques.
      referencias.forEach(referencia => {
        transaccion.delete(referencia);
      });

    });
  }

  // =====================================================
  // 12. CONVERTIR HORAS A MINUTOS
  // =====================================================

  private aMinutos(hora: string): number {
    const [horas, minutos] = hora
      .split(':')
      .map(Number);

    return horas * 60 + minutos;
  }

}
