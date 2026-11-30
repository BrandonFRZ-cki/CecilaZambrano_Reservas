import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService, perfilCompleto } from '../../services/auth';
import { validarTelefono } from '../../utils/telefono';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

type MetodoRegistro = 'TELEFONO' | 'CORREO';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, Icono, Cargando],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  error = signal('');
  cargando = signal(false);
  metodo = signal<MetodoRegistro>('TELEFONO');
  verPassword = signal(false);

  // Nombre y teléfono son obligatorios siempre.
  // El correo solo es obligatorio si el cliente elige registrarse con correo.
  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    telefono: ['', [Validators.required, validarTelefono]],
    email: [''],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  cambiarMetodo(metodo: MetodoRegistro): void {
    this.metodo.set(metodo);
    this.error.set('');

    const email = this.form.controls.email;
    email.setValidators(metodo === 'CORREO' ? [Validators.required, Validators.email] : []);
    email.updateValueAndValidity();
  }

  // Muestra el error de un campo solo después de que el usuario lo tocó.
  invalido(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  async registrarConGoogle(): Promise<void> {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    try {
      const perfil = await this.auth.iniciarConGoogle();

      // Google no entrega el teléfono: se pide en la siguiente pantalla.
      await this.router.navigateByUrl(
        perfil.rol === 'ADMIN' ? '/admin'
          : perfilCompleto(perfil) ? '/cliente'
          : '/completar-perfil'
      );
    } catch (error: unknown) {
      console.error('Error al registrar con Google:', error);

      const codigo = (error as { code?: string })?.code;

      this.error.set(
        codigo === 'auth/popup-closed-by-user'
          ? 'Se canceló el acceso con Google.'
          : 'No se pudo continuar con Google.'
      );
    } finally {
      this.cargando.set(false);
    }
  }

  async crearCuenta() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    try {
      const { nombre, telefono, email, password } = this.form.getRawValue();

      await this.auth.registrar(
        nombre,
        telefono,
        this.metodo() === 'CORREO' ? email : null,
        password
      );

      await this.router.navigateByUrl('/cliente');

    } catch (error: unknown) {
      console.error('Error al registrar usuario:', error);

      const codigo = (error as { code?: string }).code;

      switch (codigo) {
        case 'auth/email-already-in-use':
          this.error.set(
            this.metodo() === 'TELEFONO'
              ? 'Este teléfono ya está registrado. Inicia sesión.'
              : 'Este correo ya está registrado. Inicia sesión.'
          );
          break;

        case 'auth/operation-not-allowed':
          this.error.set('El registro con contraseña no está habilitado en Firebase.');
          break;

        case 'auth/weak-password':
          this.error.set('La contraseña es demasiado débil.');
          break;

        case 'permission-denied':
        case 'firestore/permission-denied':
          this.error.set('Firebase no permite guardar el perfil del usuario.');
          break;

        default:
          this.error.set(
            `No se pudo registrar el usuario. Código: ${codigo ?? 'desconocido'}`
          );
      }
    } finally {
      // Reactivar el botón aunque el registro falle.
      this.cargando.set(false);
    }
  }
}
