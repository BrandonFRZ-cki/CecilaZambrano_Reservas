import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Clientes } from '../../services/clientes';
import { ClienteSeleccionable } from '../../models/cliente';
import { validarTelefono } from '../../utils/telefono';

// Pantalla del administrador: lista de clientes y alta de clientes sin cuenta.
@Component({
  selector: 'app-clientes',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './clientes.html',
  styleUrl: './clientes.css'
})
export class ClientesPagina implements OnInit {
  private fb = inject(FormBuilder);
  private clientesServicio = inject(Clientes);

  clientes = signal<ClienteSeleccionable[]>([]);
  busqueda = signal('');
  cargando = signal(true);
  guardando = signal(false);
  mensaje = signal('');
  error = signal('');

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    telefono: ['', [Validators.required, validarTelefono]]
  });

  // Filtra por nombre o teléfono.
  clientesFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();

    return texto
      ? this.clientes().filter(c =>
          c.nombre.toLowerCase().includes(texto) || c.telefono.includes(texto))
      : this.clientes();
  });

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);

    try {
      this.clientes.set(await this.clientesServicio.obtenerTodos());
    } catch (error) {
      console.error('Error al cargar clientes:', error);
      this.error.set('No se pudieron cargar los clientes.');
    } finally {
      this.cargando.set(false);
    }
  }

  invalido(campo: 'nombre' | 'telefono'): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  async crear(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');

    try {
      const { nombre, telefono } = this.form.getRawValue();
      const ficha = await this.clientesServicio.crearFicha(nombre, telefono);

      this.form.reset();
      this.mensaje.set(`Cliente ${ficha.nombre} creado. Ya puedes agendarle una cita.`);
      await this.cargar();
    } catch (error) {
      console.error('Error al crear cliente:', error);
      this.error.set(error instanceof Error ? error.message : 'No se pudo crear el cliente.');
    } finally {
      this.guardando.set(false);
    }
  }
}
