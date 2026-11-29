import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  error = signal('');
  cargando = signal(false);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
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
      const { email, password } = this.form.getRawValue();
      const perfil = await this.auth.iniciarSesion(email, password);

      await this.router.navigateByUrl(perfil.rol === 'ADMIN' ? '/admin' : '/cliente');
    } catch {
      this.error.set('Correo o contraseña incorrectos.');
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