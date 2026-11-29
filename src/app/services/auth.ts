import { Injectable, computed, signal } from '@angular/core';
import {
  GoogleAuthProvider,
  signInWithPopup,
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

  // Se resuelve cuando Firebase informa por primera vez si hay sesión.
  private resolverListo!: () => void;
  private readonly listo = new Promise<void>(resolve => {
    this.resolverListo = resolve;
  });

  constructor() {
    // Mantiene el perfil actualizado aunque la página se recargue.
    onAuthStateChanged(auth, async usuario => {
      try {

        this.perfil.set(
          usuario && !usuario.isAnonymous
            ? await this.cargarPerfil(usuario)
            : null
        );

      } catch (error) {
        console.error('No se pudo cargar el perfil:', error);
        this.perfil.set(null);
      } finally {
        this.resolverListo();
      }
    });
  }

  // ID del usuario en Firebase Authentication. Se usa como clienteId en las reservas.
  uidActual(): string | null {
    return auth.currentUser?.uid ?? null;
  }

  // Usado por los guards: espera a que el perfil esté cargado.
  async obtenerPerfil(): Promise<PerfilUsuario | null> {
    await this.listo;
    return this.perfil();
  }

  // El registro público siempre crea clientes.

  async registrar(
    nombre: string,
    email: string,
    password: string
  ): Promise<void> {

    // Normalizar el correo electrónico.
    const correoNormalizado = email.trim().toLowerCase();

    // Crear la cuenta en Firebase Authentication.
    const credencial = await createUserWithEmailAndPassword(
      auth,
      correoNormalizado,
      password
    );

    // Crear el perfil con el mismo correo.
    const perfil: PerfilUsuario = {
      nombre: nombre.trim(),
      email: credencial.user.email ?? correoNormalizado,
      rol: 'CLIENTE'
    };

    // Guardar el perfil en Cloud Firestore.
    await setDoc(
      doc(db, 'usuarios', credencial.user.uid),
      perfil
    );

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

    const referencia = doc(db, 'usuarios', usuario.uid);
    const snapshot = await getDoc(referencia);

    if (snapshot.exists()) {
      return snapshot.data() as PerfilUsuario;
    }

    // Recuperar un perfil que no se guardó durante el registro.
    const perfil: PerfilUsuario = {
      nombre: usuario.displayName || 'Cliente',
      email: usuario.email || '',
      rol: 'CLIENTE'
    };

    await setDoc(referencia, perfil);

    return perfil;
  }


  async iniciarConGoogle(): Promise<PerfilUsuario> {
    const proveedor = new GoogleAuthProvider();

    const credencial = await signInWithPopup(auth, proveedor);
    const usuario = credencial.user;

    const referencia = doc(db, 'usuarios', usuario.uid);
    const documento = await getDoc(referencia);

    let perfil: PerfilUsuario;

    if (documento.exists()) {
      perfil = documento.data() as PerfilUsuario;
    } else {
      perfil = {
        nombre: usuario.displayName || 'Cliente',
        email: usuario.email || '',
        rol: 'CLIENTE'
      };

      await setDoc(referencia, perfil);
    }

    this.perfil.set(perfil);
    return perfil;
  }

}