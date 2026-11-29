import { AbstractControl, ValidationErrors } from '@angular/forms';

// Dominio interno para las cuentas que inician sesión con teléfono.
// Firebase Authentication (plan gratuito, sin SMS) necesita un correo,
// así que el teléfono se convierte en un correo que el usuario nunca ve.
export const DOMINIO_TELEFONO = 'telefono.ceciliazambrano.app';

// Deja solo dígitos y convierte el formato internacional de Ecuador a local.
// "+593 99 123 4567" -> "0991234567"
export function normalizarTelefono(texto: string): string {
  let digitos = (texto ?? '').replace(/[^\d+]/g, '');

  if (digitos.startsWith('+593')) {
    digitos = '0' + digitos.slice(4);
  } else if (digitos.startsWith('593') && digitos.length >= 11) {
    digitos = '0' + digitos.slice(3);
  }

  return digitos.replace(/\D/g, '');
}

// Celular (09XXXXXXXX) o fijo con código de provincia (0XXXXXXXX).
export function esTelefonoValido(texto: string): boolean {
  return /^0\d{8,9}$/.test(normalizarTelefono(texto));
}

export function correoDesdeTelefono(texto: string): string {
  return `${normalizarTelefono(texto)}@${DOMINIO_TELEFONO}`;
}

export function esCorreoDeTelefono(correo: string | null | undefined): boolean {
  return !!correo && correo.endsWith(`@${DOMINIO_TELEFONO}`);
}

// Validador para formularios reactivos.
export function validarTelefono(control: AbstractControl): ValidationErrors | null {
  const valor = String(control.value ?? '').trim();

  if (!valor) {
    return null; // "required" se encarga del campo vacío.
  }

  return esTelefonoValido(valor) ? null : { telefono: true };
}
