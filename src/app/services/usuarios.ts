import { Injectable } from '@angular/core';
import { collection, getDocs } from 'firebase/firestore';

import { db } from '../firebase';
import { PerfilUsuario } from './auth';

@Injectable({
  providedIn: 'root'
})
export class Usuarios {

  // Devuelve los perfiles indexados por uid.
  // Solo el administrador tiene permiso para leer todos los usuarios.
  async obtenerUsuarios(): Promise<Record<string, PerfilUsuario>> {
    const resultado = await getDocs(collection(db, 'usuarios'));

    return Object.fromEntries(
      resultado.docs.map(documento => [documento.id, documento.data() as PerfilUsuario])
    );
  }
}
