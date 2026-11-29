import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  error = signal('');
  cargando = signal(false);

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  async crearCuenta() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    try {
      const { nombre, email, password } = this.form.getRawValue();
      await this.auth.registrar(nombre, email, password);

      await this.router.navigateByUrl('/cliente');

    } catch (error: unknown) {
      console.error('Error al registrar usuario:', error);

      const codigo = (error as { code?: string }).code;

      switch (codigo) {
        case 'auth/email-already-in-use':
          this.error.set('Este correo ya está registrado.');
          break;

        case 'auth/operation-not-allowed':
          this.error.set('El registro con correo y contraseña no está habilitado.');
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