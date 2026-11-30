import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth';
import { validarTelefono } from '../../utils/telefono';
import { Icono } from '../../shared/icono/icono';

// Pide nombre y teléfono a los clientes que entraron con Google,
// porque Google no entrega el número de teléfono.
@Component({
  selector: 'app-completar-perfil',
  imports: [ReactiveFormsModule, Icono],
  templateUrl: './completar-perfil.html'
})
export class CompletarPerfil {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  error = signal('');
  guardando = signal(false);

  form = this.fb.nonNullable.group({
    nombre: [this.auth.perfilActual()?.nombre ?? '', [Validators.required, Validators.minLength(3)]],
    telefono: [this.auth.perfilActual()?.telefono ?? '', [Validators.required, validarTelefono]]
  });

  invalido(campo: 'nombre' | 'telefono'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    try {
      const { nombre, telefono } = this.form.getRawValue();
      await this.auth.completarPerfil(nombre, telefono);
      await this.router.navigateByUrl(this.auth.esAdmin() ? '/admin' : '/cliente');
    } catch (error) {
      console.error('Error al completar el perfil:', error);
      this.error.set('No se pudieron guardar tus datos. Inténtalo de nuevo.');
    } finally {
      this.guardando.set(false);
    }
  }

  async salir(): Promise<void> {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/');
  }
}
