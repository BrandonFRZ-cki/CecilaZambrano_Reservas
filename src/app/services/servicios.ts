
import { Injectable } from '@angular/core';
import { collection, getDocs } from 'firebase/firestore';

import { db } from '../firebase';
import { Servicio } from '../models/servicio';

@Injectable({
  providedIn: 'root'
})
export class Servicios {

  async obtenerServicios(): Promise<Servicio[]> {
    const referencia = collection(db, 'servicios');
    const resultado = await getDocs(referencia);

    return resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Servicio));
  }
}
