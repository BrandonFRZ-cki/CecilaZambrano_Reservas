import { Injectable, computed, signal } from '@angular/core';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { auth, db } from '../firebase';

export type Rol = 'ADMIN' | 'CLIENTE';

export interface PerfilUsuario {
  nombre: string;
  email: string;
  rol: Rol;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private perfil = signal<PerfilUsuario | null>(null);

  readonly perfilActual = this.perfil.asReadonly();
  readonly estaAutenticado = computed(() => this.perfil() !== null);
  readonly esAdmin = computed(() => this.perfil()?.rol === 'ADMIN');

  constructor() {
    // Mantiene el perfil actualizado aunque la página se recargue.
    onAuthStateChanged(auth, async usuario => {
      this.perfil.set(usuario ? await this.cargarPerfil(usuario) : null);
    });
  }

  // El registro público siempre crea clientes.
  async registrar(nombre: string, email: string, password: string): Promise<void> {
    const credencial = await createUserWithEmailAndPassword(auth, email, password);
    const perfil: PerfilUsuario = { nombre, email, rol: 'CLIENTE' };

    await setDoc(doc(db, 'usuarios', credencial.user.uid), perfil);
    this.perfil.set(perfil);
  }

  async iniciarSesion(email: string, password: string): Promise<PerfilUsuario> {
    const credencial = await signInWithEmailAndPassword(auth, email, password);
    const perfil = await this.cargarPerfil(credencial.user);

    this.perfil.set(perfil);
    return perfil;
  }

  async cerrarSesion(): Promise<void> {
    await signOut(auth);
  }

  // Si el documento no existe, por seguridad la cuenta queda como cliente.
  private async cargarPerfil(usuario: User): Promise<PerfilUsuario> {
    const snapshot = await getDoc(doc(db, 'usuarios', usuario.uid));

    if (snapshot.exists()) {
      return snapshot.data() as PerfilUsuario;
    }

    return {
      nombre: usuario.displayName ?? '',
      email: usuario.email ?? '',
      rol: 'CLIENTE'
    };
  }
}