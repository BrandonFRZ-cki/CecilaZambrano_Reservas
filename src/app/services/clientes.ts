import { Injectable, inject } from '@angular/core';
import { addDoc, collection, doc, getDocs, serverTimestamp, updateDoc } from 'firebase/firestore';

import { db } from '../firebase';
import { ClienteSeleccionable, FichaCliente } from '../models/cliente';
import { normalizarTelefono } from '../utils/telefono';
import { Usuarios } from './usuarios';

// Gestión de clientes para el administrador.
// Las reglas de Firestore solo permiten estas operaciones al rol ADMIN.
@Injectable({
  providedIn: 'root'
})
export class Clientes {
  private usuarios = inject(Usuarios);

  async obtenerFichas(): Promise<FichaCliente[]> {
    const resultado = await getDocs(collection(db, 'clientes'));

    return resultado.docs.map(documento => ({
      ...(documento.data() as FichaCliente),
      id: documento.id
    }));
  }

  // Une clientes con cuenta y fichas en una sola lista, ordenada por nombre.
  async obtenerTodos(): Promise<ClienteSeleccionable[]> {
    const [perfiles, fichas] = await Promise.all([
      this.usuarios.obtenerUsuarios(),
      this.obtenerFichas()
    ]);

    const registrados: ClienteSeleccionable[] = Object.entries(perfiles)
      .filter(([, perfil]) => perfil.rol === 'CLIENTE')
      .map(([uid, perfil]) => ({
        tipo: 'REGISTRADO',
        id: uid,
        nombre: perfil.nombre,
        telefono: perfil.telefono ?? '',
        email: perfil.email
      }));

    const sinCuenta: ClienteSeleccionable[] = fichas.map(ficha => ({
      tipo: 'FICHA',
      id: ficha.id!,
      nombre: ficha.nombre,
      telefono: ficha.telefono
    }));

    return [...registrados, ...sinCuenta]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  // Crea una ficha. Rechaza un teléfono que ya pertenece a otro cliente.
  async crearFicha(nombre: string, telefono: string): Promise<FichaCliente> {
    const telefonoNormalizado = normalizarTelefono(telefono);
    const existentes = await this.obtenerTodos();

    if (existentes.some(c => c.telefono === telefonoNormalizado)) {
      throw new Error('Ya existe un cliente con ese teléfono.');
    }

    const ficha: FichaCliente = {
      nombre: nombre.trim(),
      telefono: telefonoNormalizado
    };

    const referencia = await addDoc(collection(db, 'clientes'), {
      ...ficha,
      creadoEn: serverTimestamp()
    });

    return { ...ficha, id: referencia.id };
  }

  // Edita una ficha. Las reservas ya hechas conservan el contacto con que se crearon.
  async actualizarFicha(id: string, nombre: string, telefono: string): Promise<void> {
    const telefonoNormalizado = normalizarTelefono(telefono);
    const existentes = await this.obtenerTodos();

    if (existentes.some(c => c.telefono === telefonoNormalizado && !(c.tipo === 'FICHA' && c.id === id))) {
      throw new Error('Ya existe otro cliente con ese teléfono.');
    }

    await updateDoc(doc(db, 'clientes', id), {
      nombre: nombre.trim(),
      telefono: telefonoNormalizado
    });
  }
}
