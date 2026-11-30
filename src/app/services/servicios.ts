import { Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  updateDoc
} from 'firebase/firestore';

import { db } from '../firebase';
import { Servicio } from '../models/servicio';

// Duraciones permitidas por la regla de negocio (validadas también en la transacción de reserva).
export const DURACIONES_PERMITIDAS = [45, 60] as const;

export type DatosServicio = Omit<Servicio, 'id' | 'activo'>;

// Catálogo de servicios.
// Cualquiera puede leerlo; crear y editar solo lo permite Firestore al ADMIN.
@Injectable({
  providedIn: 'root'
})
export class Servicios {

  async obtenerServicios(): Promise<Servicio[]> {
    const referencia = collection(db, 'servicios');
    const resultado = await getDocs(referencia);

    return resultado.docs
      .map(documento => ({
        ...documento.data(),
        id: documento.id
      } as Servicio))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  async obtenerActivos(): Promise<Servicio[]> {
    return (await this.obtenerServicios()).filter(s => s.activo);
  }

  // Los servicios nuevos se crean activos.
  async crear(datos: DatosServicio): Promise<string> {
    const referencia = await addDoc(collection(db, 'servicios'), {
      ...this.limpiar(datos),
      activo: true
    });

    return referencia.id;
  }

  // Editar no cambia reservas existentes: cada reserva guarda su propio horario y precio.
  async actualizar(id: string, datos: DatosServicio): Promise<void> {
    await updateDoc(doc(db, 'servicios', id), { ...this.limpiar(datos) });
  }

  // Los servicios no se eliminan (pueden tener historial): se activan o desactivan.
  async cambiarActivo(id: string, activo: boolean): Promise<void> {
    await updateDoc(doc(db, 'servicios', id), { activo });
  }

  private limpiar(datos: DatosServicio): DatosServicio {
    return {
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      duracionMinutos: Number(datos.duracionMinutos),
      precioConsultorio: Number(datos.precioConsultorio),
      precioDomicilio: Number(datos.precioDomicilio)
    };
  }
}
