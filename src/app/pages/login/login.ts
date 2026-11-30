import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';
import { esTelefonoValido } from '../../utils/telefono';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

// Acepta un correo o un número de teléfono.
function correoOTelefono(control: AbstractControl): ValidationErrors | null {
  const valor = String(control.value ?? '').trim();

  if (!valor) {
    return null;
  }

  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
  return correoValido || esTelefonoValido(valor) ? null : { usuario: true };
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Icono, Cargando],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  error = signal('');
  cargando = signal(false);
  verPassword = signal(false);

  form = this.fb.nonNullable.group({
    usuario: ['', [Validators.required, correoOTelefono]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  async entrar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    try {
      const { usuario, password } = this.form.getRawValue();
      const perfil = await this.auth.iniciarSesion(usuario, password);

      await this.router.navigateByUrl(perfil.rol === 'ADMIN' ? '/admin' : '/cliente');
    } catch {
      this.error.set('Usuario o contraseña incorrectos.');
    } finally {
      this.cargando.set(false);
    }
  }

  async entrarConGoogle() {
    this.cargando.set(true);
    this.error.set('');

    try {
      const perfil = await this.auth.iniciarConGoogle();

      await this.router.navigateByUrl(
        perfil.rol === 'ADMIN' ? '/admin' : '/cliente'
      );
    } catch (error: unknown) {
      console.error('Error de autenticación con Google:', error);

      this.error.set(
        'No se pudo iniciar sesión con Google. Inténtalo nuevamente.'
      );
    } finally {
      this.cargando.set(false);
    }
  }

}