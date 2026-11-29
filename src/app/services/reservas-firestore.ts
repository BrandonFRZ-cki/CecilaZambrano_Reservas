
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

  // Referencias a las colecciones.
  private reservasRef = collection(db, 'reservas');
  private ocupadosRef = collection(db, 'horariosOcupados');

  // =====================================================
  // 1. CONSULTAR TODAS LAS RESERVAS
  // =====================================================

  // Solo debe utilizarse con permisos administrativos.
  async obtenerReservas(): Promise<Reserva[]> {
    const resultado = await getDocs(this.reservasRef);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Reserva));
  }

  // =====================================================
  // 2. CONSULTAR RESERVAS DE UN CLIENTE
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
  // 3. CONSULTAR HORARIOS OCUPADOS
  // =====================================================

  // Consulta el sistema anterior y el nuevo sistema
  // basado en bloques de 15 minutos.
  async obtenerHorariosOcupados(
    fecha: string,
    recursoId: string
  ): Promise<HorarioOcupado[]> {

    // Sistema anterior.
    const consultaAnterior = query(
      this.ocupadosRef,
      where('fecha', '==', fecha),
      where('recursoId', '==', recursoId)
    );

    // Sistema nuevo.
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

    // Convertir cada bloque de 15 minutos
    // a un intervalo con hora de inicio y fin.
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
  // 4. CREAR RESERVA - SISTEMA ANTERIOR
  // =====================================================

  // Se conserva temporalmente por compatibilidad.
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
  // 5. GUARDAR RESERVA SIN BLOQUEAR HORARIO
  // =====================================================

  // Se conserva por compatibilidad.
  // No utilizar para confirmar nuevas citas.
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
  // 6. ACTUALIZAR ESTADO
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
  // 7. CANCELAR RESERVA - SISTEMA ANTERIOR
  // =====================================================

  // Se conserva temporalmente por compatibilidad.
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
  // 8. CONSULTAR RESERVAS POR FECHA
  // =====================================================

  // Solo para administración.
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
  // 9. CREAR RESERVA SEGURA
  // =====================================================

  // Utiliza una transacción para comprobar y
  // ocupar todos los bloques de 15 minutos.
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

      // Primero comprobar todos los bloques.
      const documentos = [];

      for (const referencia of referencias) {
        documentos.push(
          await transaccion.get(referencia)
        );
      }

      // Si alguno está ocupado, rechazar.
      if (
        documentos.some(documento =>
          documento.exists()
        )
      ) {
        throw new Error('HORARIO_OCUPADO');
      }

      // Crear reserva.
      transaccion.set(
        reservaRef,
        reserva
      );

      // Registrar cada bloque ocupado.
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
  // 10. CANCELAR RESERVA SEGURA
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

      // Consultar todos los bloques.
      const documentos = [];

      for (const referencia of referencias) {
        documentos.push(
          await transaccion.get(referencia)
        );
      }

      // Verificar la propiedad de los bloques.
      const sonValidos = documentos.every(
        documento =>
          documento.exists() &&
          documento.data()['reservaId'] === reservaId
      );

      if (!sonValidos) {
        throw new Error('BLOQUES_INCONSISTENTES');
      }

      // Actualizar el estado de la reserva.
      transaccion.update(reservaRef, {
        estado: 'CANCELADA'
      });

      // Liberar todos los bloques.
      referencias.forEach(referencia => {
        transaccion.delete(referencia);
      });

    });
  }

  // =====================================================
  // 11. CONVERTIR HORA A MINUTOS
  // =====================================================

  private aMinutos(hora: string): number {
    const [horas, minutos] = hora
      .split(':')
      .map(Number);

    return horas * 60 + minutos;
  }

}
