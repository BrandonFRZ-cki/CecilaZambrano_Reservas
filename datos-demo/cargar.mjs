// Datos FICTICIOS de demostración para presentar la app en clase
// (el PDF pide "datos ficticios suficientes para probar escenarios disponibles y ocupados").
//
// Crea clientes sin cuenta con nombres y teléfonos inventados y reservas en todo noviembre
// (atendidas y canceladas) más algunas próximas (confirmadas). Todo lleva "demo: true"
// para poder borrarlo después sin tocar los datos reales.
//
// Usa el Admin SDK porque las reglas (a propósito) no permiten crear reservas con fecha pasada.
//
//   npm run cargar   -> carga los datos
//   npm run borrar   -> borra solo los datos de demostración

import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';

const PROYECTO = 'cecilia-zambrano-reservas';
const RECURSO = 'cecilia';
const COLECCIONES = ['reservas', 'bloquesOcupados', 'horariosOcupados', 'clientes', 'servicios'];

initializeApp({ credential: applicationDefault(), projectId: PROYECTO });
const db = getFirestore();

// ---------- Datos inventados ----------
const CLIENTES = [
  ['María Fernanda Ortiz', '0990000101'], ['José Luis Andrade', '0990000102'],
  ['Gabriela Paredes', '0990000103'], ['Carlos Vinueza', '0990000104'],
  ['Daniela Cárdenas', '0990000105'], ['Andrés Molina', '0990000106'],
  ['Sofía Jaramillo', '0990000107'], ['Luis Alberto Peña', '0990000108'],
  ['Valentina Rosero', '0990000109'], ['Diego Salazar', '0990000110'],
  ['Paola Espinoza', '0990000111'], ['Ricardo Guamán', '0990000112'],
  ['Camila Benítez', '0990000113'], ['Fernando Calle', '0990000114']
];

// Generador pseudoaleatorio con semilla: siempre produce los mismos datos.
let semilla = 20261101;
function azar() {
  semilla = (semilla * 1103515245 + 12345) % 2147483648;
  return semilla / 2147483648;
}
const elegir = lista => lista[Math.floor(azar() * lista.length)];

const texto = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fechaTexto = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- Borrar ----------
async function borrar() {
  let total = 0;

  for (const nombre of COLECCIONES) {
    const docs = (await db.collection(nombre).where('demo', '==', true).get()).docs;

    for (let i = 0; i < docs.length; i += 400) {
      const lote = db.batch();
      docs.slice(i, i + 400).forEach(d => lote.delete(d.ref));
      await lote.commit();
    }

    console.log(`  ${nombre}: ${docs.length} documentos de demostración borrados`);
    total += docs.length;
  }

  console.log(`\nListo: ${total} documentos borrados. Los datos reales no se tocaron.`);
}

// ---------- Cargar ----------
async function cargar() {
  const yaHay = await db.collection('reservas').where('demo', '==', true).limit(1).get();

  if (!yaHay.empty) {
    console.log('Ya hay datos de demostración. Bórralos primero con: npm run borrar');
    process.exit(1);
  }

  // Servicio: el primero activo; si no hay ninguno, se crea uno de demostración.
  let servicios = (await db.collection('servicios').where('activo', '==', true).get()).docs;

  if (servicios.length === 0) {
    const ref = await db.collection('servicios').add({
      nombre: 'Masaje general', descripcion: 'Sesión de masaje', duracionMinutos: 60,
      precioConsultorio: 25, precioDomicilio: 30, activo: true, demo: true
    });
    servicios = [await ref.get()];
  }

  const servicio = servicios[0];
  const { duracionMinutos: duracion, precioConsultorio, precioDomicilio } = servicio.data();
  console.log(`Servicio usado: ${servicio.data().nombre} (${duracion} min)`);

  // Clientes sin cuenta (fichas).
  const clientes = [];
  for (const [nombre, telefono] of CLIENTES) {
    const ref = db.collection('clientes').doc();
    clientes.push({ id: ref.id, nombre, telefono });
    await ref.set({ nombre, telefono, creadoEn: Timestamp.now(), demo: true });
  }
  console.log(`Clientes creados: ${clientes.length}`);

  // Reservas: del 2 de noviembre al 5 de diciembre de 2026, lunes a sábado.
  const ahora = new Date();
  let escrituras = [];
  const resumen = { ATENDIDA: 0, CANCELADA: 0, CONFIRMADA: 0 };

  for (let d = new Date(2026, 10, 2); d <= new Date(2026, 11, 5); d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0) continue; // domingo cerrado

    const fecha = fechaTexto(d);
    const citasDelDia = 3 + Math.floor(azar() * 4); // 3 a 6 citas
    const ocupado = [];
    const bloquesExistentes = new Set(
      (await db.collection('bloquesOcupados').where('fecha', '==', fecha).get()).docs.map(b => b.id)
    );

    for (let intento = 0, creadas = 0; creadas < citasDelDia && intento < 40; intento++) {
      // Inicio en punto o y media, entre 08:00 y la última hora que cabe antes de las 21:00.
      const inicio = 8 * 60 + Math.floor(azar() * ((21 * 60 - duracion - 8 * 60) / 30 + 1)) * 30;
      const fin = inicio + duracion;
      const bloques = [];
      for (let m = inicio; m < fin; m += 15) bloques.push(`${RECURSO}_${fecha}_${texto(m).replace(':', '')}`);

      const choca = ocupado.some(([a, b]) => inicio < b && fin > a) || bloques.some(b => bloquesExistentes.has(b));
      if (choca) continue;

      const inicioReal = new Date(`${fecha}T${texto(inicio)}:00-05:00`);
      const pasada = inicioReal < ahora;
      const estado = pasada
        ? (azar() < 0.85 ? 'ATENDIDA' : 'CANCELADA')
        : (azar() < 0.9 ? 'CONFIRMADA' : 'CANCELADA');
      const modalidad = azar() < 0.7 ? 'CONSULTORIO' : 'DOMICILIO';
      const cliente = elegir(clientes);
      const reservaRef = db.collection('reservas').doc();

      escrituras.push([reservaRef, {
        clienteId: `ficha_${cliente.id}`,
        tipoCliente: 'FICHA',
        fichaClienteId: cliente.id,
        clienteNombre: cliente.nombre,
        clienteTelefono: cliente.telefono,
        servicioId: servicio.id,
        recursoId: RECURSO,
        fecha,
        horaInicio: texto(inicio),
        horaFin: texto(fin),
        modalidad,
        precio: modalidad === 'CONSULTORIO' ? precioConsultorio : precioDomicilio,
        estado,
        inicio: Timestamp.fromDate(inicioReal),
        creadaEn: Timestamp.fromDate(new Date(inicioReal.getTime() - 3 * 86400000)),
        creadaPor: 'datos-demo',
        demo: true
      }]);

      // Las canceladas no ocupan horario; las atendidas conservan su ocupación (historial).
      if (estado !== 'CANCELADA') {
        ocupado.push([inicio, fin]);
        bloques.forEach((id, i) => escrituras.push([db.collection('bloquesOcupados').doc(id), {
          reservaId: reservaRef.id, recursoId: RECURSO, fecha, horaInicio: texto(inicio + i * 15), demo: true
        }]));
        escrituras.push([db.collection('horariosOcupados').doc(reservaRef.id), {
          recursoId: RECURSO, fecha, horaInicio: texto(inicio), horaFin: texto(fin), demo: true
        }]);
      }

      resumen[estado]++;
      creadas++;
    }
  }

  for (let i = 0; i < escrituras.length; i += 400) {
    const lote = db.batch();
    escrituras.slice(i, i + 400).forEach(([ref, datos]) => lote.set(ref, datos));
    await lote.commit();
  }

  const total = resumen.ATENDIDA + resumen.CANCELADA + resumen.CONFIRMADA;
  console.log(`Reservas creadas: ${total} (atendidas ${resumen.ATENDIDA}, canceladas ${resumen.CANCELADA}, próximas confirmadas ${resumen.CONFIRMADA})`);
  console.log('\nListo. Para quitar estos datos: npm run borrar');
}

try {
  if (process.argv.includes('--borrar')) {
    await borrar();
  } else {
    await cargar();
  }
  process.exit(0);
} catch (error) {
  if (String(error).includes('Could not load the default credentials') || String(error).includes('credential')) {
    console.error('\nFalta la clave de la cuenta de servicio. Revisa datos-demo/LEEME.md.');
  }
  console.error(error.message ?? error);
  process.exit(1);
}
