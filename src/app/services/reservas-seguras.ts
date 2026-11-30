import { Injectable } from '@angular/core';
import {
  Timestamp,
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where
} from 'firebase/firestore';

import { auth, db } from '../firebase';
import { generarBloques } from '../utils/bloques-horarios';
import { Bloqueo, HORARIO_INICIAL, HorarioDia, RECURSO_PRINCIPAL } from '../models/horario';
import { Reserva } from '../models/reserva';

export interface SolicitudReserva {
  servicioId: string;
  fecha: string;
  horaInicio: string;
  modalidad: 'CONSULTORIO' | 'DOMICILIO';
  invitadoNombre?: string;
  invitadoTelefono?: string;

  // Solo administrador: reservar a nombre de un cliente.
  paraTipo?: 'REGISTRADO' | 'FICHA';
  paraId?: string;
}

// Mensajes comprensibles para cada error de negocio.
const MENSAJES: Record<string, string> = {
  HORARIO_OCUPADO: 'Ese horario acaba de ocuparse. Elige otro.',
  FUERA_DE_HORARIO: 'Ese horario está fuera de la atención o bloqueado. Elige otro.',
  FECHA_PASADA: 'Elige una fecha y hora futuras.',
  SERVICIO_NO_DISPONIBLE: 'El servicio ya no está disponible.',
  CLIENTE_NO_EXISTE: 'El cliente seleccionado no existe.',
  DATOS_INVALIDOS: 'Faltan datos o no son válidos.',
  SIN_SESION: 'Inicia sesión o continúa como invitado.',
  RESERVA_NO_EXISTE: 'La reserva no existe.',
  RESERVA_NO_CONFIRMADA: 'La reserva ya no está confirmada.',
  'permission-denied': 'No tienes permiso para esta operación o el horario ya está ocupado.'
};

function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function aTexto(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

// Inicio de la cita en hora de Ecuador (UTC-5), para que las reglas
// puedan comparar con la hora del servidor (request.time).
function inicioEcuador(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00-05:00`);
}

// Crea y cancela reservas con transacciones de Cloud Firestore (sin backend propio, Fase I).
//
// Cómo se evita el doble agendamiento:
// cada cita ocupa bloques de 15 minutos con ID fijo "recurso_fecha_HHMM" en 'bloquesOcupados'.
// La transacción lee esos bloques y, si alguno existe, rechaza la reserva. Además, las reglas
// de Firestore solo permiten CREAR un bloque que no existe: si dos personas confirman a la vez
// el mismo horario, la segunda escritura falla y su transacción completa se descarta.
@Injectable({
  providedIn: 'root'
})
export class ReservasSeguras {

  async crear(solicitud: SolicitudReserva): Promise<string> {
    try {
      return await this.crearEnTransaccion(solicitud);
    } catch (error) {
      throw this.traducir(error);
    }
  }

  async cancelar(reservaId: string): Promise<void> {
    try {
      await this.cancelarEnTransaccion(reservaId);
    } catch (error) {
      throw this.traducir(error);
    }
  }

  private async crearEnTransaccion(solicitud: SolicitudReserva): Promise<string> {
    const usuario = auth.currentUser;

    if (!usuario) {
      throw new Error('SIN_SESION');
    }

    const { servicioId, fecha, horaInicio, modalidad } = solicitud;

    if (
      !servicioId ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
      !/^\d{2}:\d{2}$/.test(horaInicio) ||
      !['CONSULTORIO', 'DOMICILIO'].includes(modalidad)
    ) {
      throw new Error('DATOS_INVALIDOS');
    }

    const inicio = inicioEcuador(fecha, horaInicio);

    if (inicio.getTime() <= Date.now()) {
      throw new Error('FECHA_PASADA');
    }

    // Las transacciones del navegador no pueden hacer consultas: los bloqueos se leen antes.
    const bloqueos = (await getDocs(query(collection(db, 'bloqueos'), where('fecha', '==', fecha))))
      .docs.map(d => d.data() as Bloqueo);

    const reservaRef = doc(collection(db, 'reservas'));

    await runTransaction(db, async transaccion => {
      // ---------- Lecturas (todas antes de escribir) ----------
      const servicioDoc = await transaccion.get(doc(db, 'servicios', servicioId));
      const servicio = servicioDoc.data();

      if (!servicioDoc.exists() || !servicio?.['activo']) {
        throw new Error('SERVICIO_NO_DISPONIBLE');
      }

      const duracion = Number(servicio['duracionMinutos']);

      if (duracion !== 45 && duracion !== 60) {
        throw new Error('SERVICIO_NO_DISPONIBLE');
      }

      const horarioDoc = await transaccion.get(doc(db, 'configuracion', 'horario'));
      const dias = (horarioDoc.data()?.['dias'] ?? HORARIO_INICIAL) as Record<string, HorarioDia>;
      const dia = dias[String(new Date(`${fecha}T12:00:00`).getDay())];
      const minutoInicio = aMinutos(horaInicio);
      const minutoFin = minutoInicio + duracion;

      const bloqueado = bloqueos.some(b =>
        !b.horaInicio || !b.horaFin ||
        (minutoInicio < aMinutos(b.horaFin) && minutoFin > aMinutos(b.horaInicio))
      );

      if (
        !dia?.abierto ||
        minutoInicio % 15 !== 0 ||
        minutoInicio < aMinutos(dia.inicio) ||
        minutoFin > aMinutos(dia.fin) ||
        bloqueado
      ) {
        throw new Error('FUERA_DE_HORARIO');
      }

      const datosCliente = await this.datosCliente(transaccion, solicitud, usuario.uid, usuario.isAnonymous);

      const referenciasBloques = generarBloques(RECURSO_PRINCIPAL, fecha, horaInicio, duracion)
        .map(id => doc(db, 'bloquesOcupados', id));

      for (const referencia of referenciasBloques) {
        if ((await transaccion.get(referencia)).exists()) {
          throw new Error('HORARIO_OCUPADO');
        }
      }

      // ---------- Escrituras ----------
      const horaFin = aTexto(minutoFin);
      const precio = modalidad === 'CONSULTORIO' ? servicio['precioConsultorio'] : servicio['precioDomicilio'];

      transaccion.set(reservaRef, {
        ...datosCliente,
        servicioId,
        recursoId: RECURSO_PRINCIPAL,
        fecha,
        horaInicio,
        horaFin,
        modalidad,
        precio,
        estado: 'CONFIRMADA',
        inicio: Timestamp.fromDate(inicio),
        creadaEn: serverTimestamp()
      });

      referenciasBloques.forEach((referencia, i) => {
        transaccion.set(referencia, {
          reservaId: reservaRef.id,
          recursoId: RECURSO_PRINCIPAL,
          fecha,
          horaInicio: aTexto(minutoInicio + i * 15)
        });
      });

      // Copia sin datos personales para la auditoría y la vista de disponibilidad.
      transaccion.set(doc(db, 'horariosOcupados', reservaRef.id), {
        recursoId: RECURSO_PRINCIPAL,
        fecha,
        horaInicio,
        horaFin
      });
    });

    return reservaRef.id;
  }

  // Quién es el cliente de la reserva: el propio usuario, un invitado
  // o (solo administrador) un cliente elegido de la lista.
  private async datosCliente(
    transaccion: Parameters<Parameters<typeof runTransaction>[1]>[0],
    solicitud: SolicitudReserva,
    uid: string,
    esAnonimo: boolean
  ): Promise<Record<string, unknown>> {

    if (solicitud.paraTipo) {
      if (esAnonimo || !solicitud.paraId) {
        throw new Error('DATOS_INVALIDOS');
      }

      // Las reglas de Firestore solo dejan leer estos documentos al administrador.
      const ruta = solicitud.paraTipo === 'FICHA' ? 'clientes' : 'usuarios';
      const clienteDoc = await transaccion.get(doc(db, ruta, solicitud.paraId));
      const cliente = clienteDoc.data();

      if (!clienteDoc.exists() || cliente?.['rol'] === 'ADMIN') {
        throw new Error('CLIENTE_NO_EXISTE');
      }

      return {
        clienteId: solicitud.paraTipo === 'FICHA' ? `ficha_${solicitud.paraId}` : solicitud.paraId,
        tipoCliente: solicitud.paraTipo,
        clienteNombre: cliente?.['nombre'] ?? '',
        clienteTelefono: cliente?.['telefono'] ?? '',
        creadaPor: uid,
        ...(solicitud.paraTipo === 'FICHA' ? { fichaClienteId: solicitud.paraId } : {})
      };
    }

    if (esAnonimo) {
      const nombre = solicitud.invitadoNombre?.trim() ?? '';
      const telefono = solicitud.invitadoTelefono?.trim() ?? '';

      if (nombre.length < 3 || !/^\+?[0-9\s-]{7,20}$/.test(telefono)) {
        throw new Error('DATOS_INVALIDOS');
      }

      return { clienteId: uid, tipoCliente: 'INVITADO', invitadoNombre: nombre, invitadoTelefono: telefono };
    }

    const perfil = (await transaccion.get(doc(db, 'usuarios', uid))).data();

    return {
      clienteId: uid,
      tipoCliente: 'REGISTRADO',
      clienteNombre: perfil?.['nombre'] ?? '',
      clienteTelefono: perfil?.['telefono'] ?? ''
    };
  }

  private async cancelarEnTransaccion(reservaId: string): Promise<void> {
    if (!reservaId.trim()) {
      throw new Error('DATOS_INVALIDOS');
    }

    const reservaRef = doc(db, 'reservas', reservaId);
    const ocupadoRef = doc(db, 'horariosOcupados', reservaId);

    await runTransaction(db, async transaccion => {
      const snapshot = await transaccion.get(reservaRef);

      if (!snapshot.exists()) {
        throw new Error('RESERVA_NO_EXISTE');
      }

      const reserva = snapshot.data() as Reserva;

      if (reserva.estado !== 'CONFIRMADA') {
        throw new Error('RESERVA_NO_CONFIRMADA');
      }

      const duracion = aMinutos(reserva.horaFin) - aMinutos(reserva.horaInicio);
      const referencias = generarBloques(reserva.recursoId, reserva.fecha, reserva.horaInicio, duracion)
        .map(id => doc(db, 'bloquesOcupados', id));

      const bloques = [];
      for (const referencia of referencias) {
        bloques.push(await transaccion.get(referencia));
      }
      const ocupado = await transaccion.get(ocupadoRef);

      // La reserva se conserva como historial; solo cambia su estado.
      transaccion.update(reservaRef, { estado: 'CANCELADA' });

      // Liberar el horario: solo los bloques que pertenecen a esta reserva.
      bloques.forEach((bloque, i) => {
        if (bloque.exists() && bloque.data()['reservaId'] === reservaId) {
          transaccion.delete(referencias[i]);
        }
      });

      if (ocupado.exists()) {
        transaccion.delete(ocupadoRef);
      }
    });
  }

  private traducir(error: unknown): Error {
    const codigo = error instanceof Error
      ? ((error as { code?: string }).code ?? error.message)
      : '';

    console.error('Error en la reserva:', error);
    return new Error(MENSAJES[codigo] ?? 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
}
