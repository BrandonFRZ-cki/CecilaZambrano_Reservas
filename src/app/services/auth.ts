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
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

import { auth, db } from '../firebase';
import { correoDesdeTelefono, esCorreoDeTelefono, normalizarTelefono } from '../utils/telefono';

export type Rol = 'ADMIN' | 'CLIENTE';

export interface PerfilUsuario {
  nombre: string;
  email: string;      // Vacío si la cuenta se creó con teléfono.
  telefono?: string;  // Obligatorio para clientes (las cuentas de Google lo completan después).
  rol: Rol;
}

// Un cliente necesita nombre y teléfono para que el consultorio pueda contactarlo.
export function perfilCompleto(perfil: PerfilUsuario | null): boolean {
  return !!perfil && (perfil.rol === 'ADMIN' || (!!perfil.nombre?.trim() && !!perfil.telefono));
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
  // Si no se indica correo, la cuenta se crea con el teléfono como usuario.
  async registrar(
    nombre: string,
    telefono: string,
    email: string | null,
    password: string
  ): Promise<void> {

    const telefonoNormalizado = normalizarTelefono(telefono);
    const correoReal = email?.trim().toLowerCase() || '';
    const correoAcceso = correoReal || correoDesdeTelefono(telefonoNormalizado);

    // Crear la cuenta en Firebase Authentication.
    const credencial = await createUserWithEmailAndPassword(
      auth,
      correoAcceso,
      password
    );

    const perfil: PerfilUsuario = {
      nombre: nombre.trim(),
      email: correoReal,
      telefono: telefonoNormalizado,
      rol: 'CLIENTE'
    };

    // Guardar el perfil en Cloud Firestore.
    await setDoc(doc(db, 'usuarios', credencial.user.uid), perfil);

    this.perfil.set(perfil);
  }

  // Acepta un correo o un número de teléfono como usuario.
  async iniciarSesion(identificador: string, password: string): Promise<PerfilUsuario> {
    const valor = identificador.trim();
    const correo = valor.includes('@') ? valor.toLowerCase() : correoDesdeTelefono(valor);

    const credencial = await signInWithEmailAndPassword(auth, correo, password);
    const perfil = await this.cargarPerfil(credencial.user);

    this.perfil.set(perfil);
    return perfil;
  }

  // Completa los datos que faltan (por ejemplo, tras entrar con Google).
  async completarPerfil(nombre: string, telefono: string): Promise<void> {
    const uid = this.uidActual();
    const actual = this.perfil();

    if (!uid || !actual) {
      throw new Error('No hay sesión iniciada.');
    }

    const cambios = {
      nombre: nombre.trim(),
      telefono: normalizarTelefono(telefono)
    };

    await updateDoc(doc(db, 'usuarios', uid), cambios);
    this.perfil.set({ ...actual, ...cambios });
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
      email: esCorreoDeTelefono(usuario.email) ? '' : usuario.email || '',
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