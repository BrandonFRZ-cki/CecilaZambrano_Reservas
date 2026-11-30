import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { DURACIONES_PERMITIDAS, Servicios } from '../../services/servicios';
import { Servicio } from '../../models/servicio';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

// CRUD de servicios para el administrador:
// crear, listar, editar y activar/desactivar (no se eliminan por el historial).
@Component({
  selector: 'app-servicios-admin',
  imports: [ReactiveFormsModule, Icono, Cargando],
  templateUrl: './servicios-admin.html',
  styleUrl: './servicios-admin.css'
})
export class ServiciosAdmin implements OnInit {
  private fb = inject(FormBuilder);
  private serviciosFirestore = inject(Servicios);

  readonly duraciones = DURACIONES_PERMITIDAS;

  servicios = signal<Servicio[]>([]);
  cargando = signal(true);
  guardando = signal(false);
  procesandoId = signal('');
  editandoId = signal<string | null>(null);
  formularioAbierto = signal(false);
  mensaje = signal('');
  error = signal('');

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
    descripcion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]],
    duracionMinutos: [60, [Validators.required]],
    precioConsultorio: [25, [Validators.required, Validators.min(0), Validators.max(1000)]],
    precioDomicilio: [30, [Validators.required, Validators.min(0), Validators.max(1000)]]
  });

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);

    try {
      this.servicios.set(await this.serviciosFirestore.obtenerServicios());
    } catch (error) {
      console.error('Error al cargar servicios:', error);
      this.error.set('No se pudieron cargar los servicios.');
    } finally {
      this.cargando.set(false);
    }
  }

  invalido(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  nuevo(): void {
    this.editandoId.set(null);
    this.form.reset({ nombre: '', descripcion: '', duracionMinutos: 60, precioConsultorio: 25, precioDomicilio: 30 });
    this.formularioAbierto.set(true);
    this.limpiarMensajes();
  }

  editar(servicio: Servicio): void {
    this.editandoId.set(servicio.id ?? null);
    this.form.reset({
      nombre: servicio.nombre,
      descripcion: servicio.descripcion,
      duracionMinutos: servicio.duracionMinutos,
      precioConsultorio: servicio.precioConsultorio,
      precioDomicilio: servicio.precioDomicilio
    });
    this.formularioAbierto.set(true);
    this.limpiarMensajes();
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.editandoId.set(null);
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.limpiarMensajes();

    try {
      const datos = this.form.getRawValue();
      const id = this.editandoId();

      if (id) {
        await this.serviciosFirestore.actualizar(id, datos);
        this.mensaje.set(`Servicio "${datos.nombre}" actualizado. Las reservas ya hechas no cambian.`);
      } else {
        await this.serviciosFirestore.crear(datos);
        this.mensaje.set(`Servicio "${datos.nombre}" creado y visible para los clientes.`);
      }

      this.cerrarFormulario();
      await this.cargar();
    } catch (error) {
      console.error('Error al guardar el servicio:', error);
      this.error.set('No se pudo guardar el servicio. Verifica que tu cuenta sea administradora.');
    } finally {
      this.guardando.set(false);
    }
  }

  async cambiarActivo(servicio: Servicio): Promise<void> {
    if (!servicio.id) {
      return;
    }

    this.procesandoId.set(servicio.id);
    this.limpiarMensajes();

    try {
      await this.serviciosFirestore.cambiarActivo(servicio.id, !servicio.activo);
      this.servicios.update(lista =>
        lista.map(s => (s.id === servicio.id ? { ...s, activo: !s.activo } : s))
      );
      this.mensaje.set(
        servicio.activo
          ? `"${servicio.nombre}" ya no aparece para reservar. Sus reservas se conservan.`
          : `"${servicio.nombre}" vuelve a estar disponible.`
      );
    } catch (error) {
      console.error('Error al cambiar el estado del servicio:', error);
      this.error.set('No se pudo cambiar el estado del servicio.');
    } finally {
      this.procesandoId.set('');
    }
  }

  private limpiarMensajes(): void {
    this.mensaje.set('');
    this.error.set('');
  }
}
