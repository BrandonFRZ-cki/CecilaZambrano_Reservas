import { Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where
} from 'firebase/firestore';

import { db } from '../firebase';
import { Bloqueo, HORARIO_INICIAL, HorarioAtencion, HorarioDia } from '../models/horario';

// Horario de atención y bloqueos guardados en Firestore.
// - configuracion/horario: { dias: { "0": {abierto, inicio, fin}, ..., "6": {...} } }
// - bloqueos/{id}: { fecha, horaInicio?, horaFin?, motivo? }
// Todos pueden leerlos (para mostrar disponibilidad); solo el ADMIN los modifica.
// La transacción de reserva (services/reservas-seguras.ts) valida contra estos mismos datos.
@Injectable({
  providedIn: 'root'
})
export class Disponibilidad {

  async obtenerHorario(): Promise<HorarioAtencion> {
    const documento = await getDoc(doc(db, 'configuracion', 'horario'));
    const dias = documento.data()?.['dias'] as Record<string, HorarioDia> | undefined;

    if (!dias) {
      return structuredClone(HORARIO_INICIAL);
    }

    const horario: HorarioAtencion = {};

    for (let d = 0; d < 7; d++) {
      horario[d] = dias[String(d)] ?? HORARIO_INICIAL[d];
    }

    return horario;
  }

  async guardarHorario(horario: HorarioAtencion): Promise<void> {
    const dias: Record<string, HorarioDia> = {};

    for (let d = 0; d < 7; d++) {
      const dia = horario[d];
      dias[String(d)] = { abierto: !!dia.abierto, inicio: dia.inicio, fin: dia.fin };
    }

    await setDoc(doc(db, 'configuracion', 'horario'), {
      dias,
      actualizadoEn: serverTimestamp()
    });
  }

  // Bloqueos desde una fecha (por defecto, hoy) en adelante.
  async obtenerBloqueos(desde: string): Promise<Bloqueo[]> {
    const consulta = query(collection(db, 'bloqueos'), where('fecha', '>=', desde));
    const resultado = await getDocs(consulta);

    return resultado.docs
      .map(d => ({ ...(d.data() as Bloqueo), id: d.id }))
      .sort((a, b) => `${a.fecha} ${a.horaInicio ?? ''}`.localeCompare(`${b.fecha} ${b.horaInicio ?? ''}`));
  }

  async crearBloqueo(bloqueo: Bloqueo): Promise<void> {
    const datos: Record<string, unknown> = {
      fecha: bloqueo.fecha,
      motivo: bloqueo.motivo?.trim() ?? '',
      creadoEn: serverTimestamp()
    };

    if (bloqueo.horaInicio && bloqueo.horaFin) {
      datos['horaInicio'] = bloqueo.horaInicio;
      datos['horaFin'] = bloqueo.horaFin;
    }

    await addDoc(collection(db, 'bloqueos'), datos);
  }

  async eliminarBloqueo(id: string): Promise<void> {
    await deleteDoc(doc(db, 'bloqueos', id));
  }
}
