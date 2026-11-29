
import { Injectable } from '@angular/core';
import { getIdToken } from 'firebase/auth';

import { auth } from '../firebase';

export interface SolicitudReserva {
  servicioId: string;
  fecha: string;
  horaInicio: string;
  modalidad: 'CONSULTORIO' | 'DOMICILIO';
  invitadoNombre?: string;
  invitadoTelefono?: string;

  // Solo administrador: reservar a nombre de un cliente.
  paraTipo?: 'REGISTRADO' | 'FICHA';
  paraId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReservasApi {

  private async solicitar(
    datos: Record<string, unknown>
  ): Promise<{ id?: string; ok?: boolean }> {

    const usuario = auth.currentUser;

    if (!usuario) {
      throw new Error(
        'Debes iniciar sesión o continuar como invitado.'
      );
    }

    const token = await getIdToken(usuario);

    let respuesta: Response;

    try {
      respuesta = await fetch('/api/reservas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datos)
      });
    } catch {
      throw new Error(
        'No se pudo conectar con el servidor de reservas.'
      );
    }

    let resultado: {
      id?: string;
      ok?: boolean;
      error?: string;
    };

    try {
      resultado = await respuesta.json();
    } catch {
      throw new Error(
        'La API no devolvió una respuesta válida.'
      );
    }

    if (!respuesta.ok) {
      throw new Error(
        resultado.error || 'Error al procesar la reserva.'
      );
    }

    return resultado;
  }

  async crear(datos: SolicitudReserva): Promise<string> {
    const resultado = await this.solicitar({
      accion: 'crear',
      ...datos
    });

    if (!resultado.id) {
      throw new Error(
        'La API no devolvió el identificador de reserva.'
      );
    }

    return resultado.id;
  }

  async cancelar(reservaId: string): Promise<void> {
    await this.solicitar({
      accion: 'cancelar',
      reservaId
    });
  }
}
