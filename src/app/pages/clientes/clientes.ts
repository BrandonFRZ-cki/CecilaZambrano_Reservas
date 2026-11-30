import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Clientes } from '../../services/clientes';
import { ClienteSeleccionable } from '../../models/cliente';
import { validarTelefono } from '../../utils/telefono';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

// CRUD de clientes del administrador:
// crear y editar fichas (clientes sin cuenta), listar y buscar todos los clientes.
// No se eliminan para no perder el historial de sus reservas.
@Component({
  selector: 'app-clientes',
  imports: [ReactiveFormsModule, RouterLink, Icono, Cargando],
  templateUrl: './clientes.html',
  styleUrl: './clientes.css'
})
export class ClientesPagina implements OnInit {
  private fb = inject(FormBuilder);
  private clientesServicio = inject(Clientes);

  clientes = signal<ClienteSeleccionable[]>([]);
  busqueda = signal('');
  filtroTipo = signal<'TODOS' | 'REGISTRADO' | 'FICHA'>('TODOS');
  cargando = signal(true);
  guardando = signal(false);
  editandoId = signal<string | null>(null);
  mensaje = signal('');
  error = signal('');

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    telefono: ['', [Validators.required, validarTelefono]]
  });

  // Filtra por nombre o teléfono y por tipo de cliente.
  clientesFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const tipo = this.filtroTipo();

    return this.clientes().filter(c =>
      (tipo === 'TODOS' || c.tipo === tipo) &&
      (!texto || c.nombre.toLowerCase().includes(texto) || c.telefono.includes(texto))
    );
  });

  conCuenta = computed(() => this.clientes().filter(c => c.tipo === 'REGISTRADO').length);
  sinCuenta = computed(() => this.clientes().filter(c => c.tipo === 'FICHA').length);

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

  inicial(nombre: string): string {
    return nombre.trim().charAt(0).toUpperCase() || '?';
  }

  editar(cliente: ClienteSeleccionable): void {
    this.editandoId.set(cliente.id);
    this.form.reset({ nombre: cliente.nombre, telefono: cliente.telefono });
    this.mensaje.set('');
    this.error.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
    this.form.reset({ nombre: '', telefono: '' });
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');

    try {
      const { nombre, telefono } = this.form.getRawValue();
      const id = this.editandoId();

      if (id) {
        await this.clientesServicio.actualizarFicha(id, nombre, telefono);
        this.mensaje.set(`Datos de ${nombre.trim()} actualizados.`);
      } else {
        const ficha = await this.clientesServicio.crearFicha(nombre, telefono);
        this.mensaje.set(`Cliente ${ficha.nombre} creado. Ya puedes agendarle una cita.`);
      }

      this.cancelarEdicion();
      await this.cargar();
    } catch (error) {
      console.error('Error al guardar cliente:', error);
      this.error.set(error instanceof Error ? error.message : 'No se pudo guardar el cliente.');
    } finally {
      this.guardando.set(false);
    }
  }
}
