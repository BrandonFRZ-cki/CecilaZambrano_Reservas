// Pruebas de las reglas de Firestore con el emulador local.
// Comprueban: reserva válida, rechazo de solapamiento, fecha pasada, precio manipulado,
// acceso a reservas ajenas, cancelación que libera el horario, roles y estados finales.
//
// Cómo ejecutarlas (requiere Java):
//   cd pruebas-reglas
//   npm install
//   npm test
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';

const reglas = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({
  projectId: 'demo-cz',
  firestore: { rules: reglas, host: '127.0.0.1', port: 8080 }
});

await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'servicios/s1'), { nombre: 'Masaje', activo: true, duracionMinutos: 60, precioConsultorio: 25, precioDomicilio: 30 });
  await setDoc(doc(db, 'usuarios/admin'), { nombre: 'Admin', rol: 'ADMIN' });
  await setDoc(doc(db, 'usuarios/u1'), { nombre: 'Ana', rol: 'CLIENTE', telefono: '0991234567' });
  await setDoc(doc(db, 'usuarios/u2'), { nombre: 'Luis', rol: 'CLIENTE', telefono: '0997654321' });
  await setDoc(doc(db, 'clientes/f1'), { nombre: 'Rosa', telefono: '0981112233' });
});

const futuro = Timestamp.fromDate(new Date(Date.now() + 3 * 86400000));
const pasado = Timestamp.fromDate(new Date(Date.now() - 86400000));

// Lote igual al de ReservasSeguras: reserva + 4 bloques + horario ocupado.
function lote(db, id, datos, inicio = '10:00', fin = '11:00') {
  const b = writeBatch(db);
  b.set(doc(db, 'reservas', id), {
    servicioId: 's1', recursoId: 'cecilia', fecha: '2030-01-07', horaInicio: inicio, horaFin: fin,
    modalidad: 'CONSULTORIO', precio: 25, estado: 'CONFIRMADA', inicio: futuro, ...datos
  });
  const [h, m] = inicio.split(':').map(Number);
  for (let i = 0; i < 4; i++) {
    const t = h * 60 + m + i * 15;
    const hora = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    b.set(doc(db, 'bloquesOcupados', `cecilia_2030-01-07_${hora.replace(':', '')}`), {
      reservaId: id, recursoId: 'cecilia', fecha: '2030-01-07', horaInicio: hora
    });
  }
  b.set(doc(db, 'horariosOcupados', id), { recursoId: 'cecilia', fecha: '2030-01-07', horaInicio: inicio, horaFin: fin });
  return b.commit();
}

function cancelar(db, id, inicio = '10:00') {
  const b = writeBatch(db);
  b.update(doc(db, 'reservas', id), { estado: 'CANCELADA' });
  const [h, m] = inicio.split(':').map(Number);
  for (let i = 0; i < 4; i++) {
    const t = h * 60 + m + i * 15;
    b.delete(doc(db, 'bloquesOcupados', `cecilia_2030-01-07_${String(Math.floor(t / 60)).padStart(2, '0')}${String(t % 60).padStart(2, '0')}`));
  }
  b.delete(doc(db, 'horariosOcupados', id));
  return b.commit();
}

const u1 = env.authenticatedContext('u1').firestore();
const u2 = env.authenticatedContext('u2').firestore();
const admin = env.authenticatedContext('admin').firestore();
const anonimo = env.authenticatedContext('anon1', { firebase: { sign_in_provider: 'anonymous' } }).firestore();

const casos = [
  ['Cliente crea una reserva válida', () => assertSucceeds(lote(u1, 'r1', { clienteId: 'u1', tipoCliente: 'REGISTRADO' }))],
  ['Otro cliente NO puede ocupar un horario superpuesto (10:30)', () => assertFails(lote(u2, 'r2', { clienteId: 'u2', tipoCliente: 'REGISTRADO' }, '10:30', '11:30'))],
  ['Otro cliente SÍ puede reservar justo al terminar (11:00)', () => assertSucceeds(lote(u2, 'r3', { clienteId: 'u2', tipoCliente: 'REGISTRADO' }, '11:00', '12:00'))],
  ['Rechaza una fecha pasada', () => assertFails(lote(u1, 'r4', { clienteId: 'u1', tipoCliente: 'REGISTRADO', inicio: pasado }, '14:00', '15:00'))],
  ['Rechaza un precio manipulado', () => assertFails(lote(u1, 'r5', { clienteId: 'u1', tipoCliente: 'REGISTRADO', precio: 1 }, '14:00', '15:00'))],
  ['Rechaza reservar a nombre de otro cliente', () => assertFails(lote(u1, 'r6', { clienteId: 'u2', tipoCliente: 'REGISTRADO' }, '14:00', '15:00'))],
  ['Cliente NO puede leer la reserva de otro', () => assertFails(getDoc(doc(u2, 'reservas/r1')))],
  ['Cliente lee su propia reserva', () => assertSucceeds(getDoc(doc(u1, 'reservas/r1')))],
  ['Cliente NO puede cancelar la reserva de otro', () => assertFails(cancelar(u2, 'r1'))],
  ['Cliente cancela su reserva y libera el horario', () => assertSucceeds(cancelar(u1, 'r1'))],
  ['Tras cancelar, otro cliente puede tomar ese horario', () => assertSucceeds(lote(u2, 'r7', { clienteId: 'u2', tipoCliente: 'REGISTRADO' }, '10:00', '11:00'))],
  ['Invitado anónimo reserva con nombre y teléfono', () => assertSucceeds(lote(anonimo, 'r8', { clienteId: 'anon1', tipoCliente: 'INVITADO', invitadoNombre: 'Pedro', invitadoTelefono: '0991112222' }, '15:00', '16:00'))],
  ['Admin reserva para un cliente sin cuenta (ficha)', () => assertSucceeds(lote(admin, 'r9', { clienteId: 'ficha_f1', tipoCliente: 'FICHA', clienteNombre: 'Rosa', clienteTelefono: '0981112233' }, '17:00', '18:00'))],
  ['Cliente NO puede marcar como atendida', () => assertFails(writeBatch(u2).update(doc(u2, 'reservas/r7'), { estado: 'ATENDIDA' }).commit())],
  ['Admin marca como atendida', () => assertSucceeds(writeBatch(admin).update(doc(admin, 'reservas/r9'), { estado: 'ATENDIDA' }).commit())],
  ['Estado final: no se puede volver a CONFIRMADA', () => assertFails(writeBatch(admin).update(doc(admin, 'reservas/r9'), { estado: 'CONFIRMADA' }).commit())],
  ['Cliente NO puede leer fichas de clientes', () => assertFails(getDoc(doc(u1, 'clientes/f1')))],
  ['Cualquiera lee la disponibilidad (bloques)', () => assertSucceeds(getDoc(doc(anonimo, 'bloquesOcupados/cecilia_2030-01-07_1000')))],
  ['Cliente NO puede cambiarse el rol a ADMIN', () => assertFails(writeBatch(u1).update(doc(u1, 'usuarios/u1'), { rol: 'ADMIN' }).commit())]
];

let fallos = 0;
for (const [nombre, prueba] of casos) {
  try {
    await prueba();
    console.log(`  ✔ ${nombre}`);
  } catch (e) {
    fallos++;
    console.log(`  ✘ ${nombre}\n      ${e.message.split('\n')[0]}`);
  }
}
console.log(`\n${casos.length - fallos}/${casos.length} pruebas de reglas pasaron`);
await env.cleanup();
process.exit(fallos ? 1 : 0);
