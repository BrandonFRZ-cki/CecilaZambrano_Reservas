
'use strict';

// PROTOTIPO ACADÉMICO
// Las reservas son de demostración y no se guardan en Firebase.

// Elementos del formulario.
const form = document.querySelector('#form-reserva');
const fechaInput = document.querySelector('#fecha');
const horaSelect = document.querySelector('#hora');
const servicioSelect = document.querySelector('#servicio');
const modalidadSelect = document.querySelector('#modalidad');
const detalle = document.querySelector('#detalle');
const mensaje = document.querySelector('#mensaje');
const lista = document.querySelector('#lista-reservas');

// Reservas almacenadas temporalmente.
const citas = [];

// Horario ocupado de ejemplo: 10:00 a 11:00.
const ejemplosOcupados = [
  {
    fecha: '',
    inicio: 600,
    fin: 660
  }
];

// Convierte "10:30" a minutos.
function enMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

// Convierte minutos a "HH:mm".
function formatoHora(minutos) {
  const horas = String(
    Math.floor(minutos / 60)
  ).padStart(2, '0');

  const mins = String(
    minutos % 60
  ).padStart(2, '0');

  return `${horas}:${mins}`;
}

// Fecha local YYYY-MM-DD.
function fechaLocal(fecha) {
  const anio = fecha.getFullYear();

  const mes = String(
    fecha.getMonth() + 1
  ).padStart(2, '0');

  const dia = String(
    fecha.getDate()
  ).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

// Configurar fecha actual.
const hoy = fechaLocal(new Date());

fechaInput.min = hoy;
fechaInput.value = hoy;

ejemplosOcupados[0].fecha = hoy;

// Comprueba si dos horarios se superponen.
function cruza(inicio, fin, ocupado) {
  return inicio < ocupado.fin &&
         fin > ocupado.inicio;
}

// Calcula los horarios disponibles.
function actualizarHorarios() {
  const fecha = fechaInput.value;
  const duracion = Number(servicioSelect.value);
  const actual = new Date();

  horaSelect.replaceChildren();

  const dia = new Date(`${fecha}T12:00:00`);

  if (
    !fecha ||
    Number.isNaN(dia.getTime()) ||
    dia.getDay() === 0 ||
    fecha < fechaLocal(actual)
  ) {
    horaSelect.add(
      new Option('Día no disponible', '')
    );

    horaSelect.disabled = true;
    actualizarDetalle();
    return;
  }

  const ocupadas = [
    ...ejemplosOcupados,
    ...citas
  ].filter(c =>
    c.fecha === fecha &&
    c.estado !== 'CANCELADA'
  );

  // Atención de 08:00 a 21:00.
  // Horarios cada 15 minutos.
  for (
    let inicio = 8 * 60;
    inicio + duracion <= 21 * 60;
    inicio += 15
  ) {
    const fin = inicio + duracion;

    const candidato = new Date(
      `${fecha}T${formatoHora(inicio)}:00`
    );

    // Excluir horas pasadas y ocupadas.
    if (
      candidato <= actual ||
      ocupadas.some(c => cruza(inicio, fin, c))
    ) {
      continue;
    }

    const hora = formatoHora(inicio);

    horaSelect.add(new Option(hora, hora));
  }

  horaSelect.disabled =
    horaSelect.options.length === 0;

  if (horaSelect.disabled) {
    horaSelect.add(
      new Option('No hay horarios libres', '')
    );
  }

  actualizarDetalle();
}

// Actualiza el resumen de la reserva.
function actualizarDetalle() {
  const duracion = Number(servicioSelect.value);

  let precio;

  if (duracion === 60) {
    precio =
      modalidadSelect.value === 'CONSULTORIO'
        ? 25
        : 30;
  } else {
    precio =
      modalidadSelect.value === 'CONSULTORIO'
        ? 20
        : 25;
  }

  if (!horaSelect.value) {
    detalle.textContent =
      'Selecciona un día con horarios disponibles.';
    return;
  }

  const fin =
    enMinutos(horaSelect.value) + duracion;

  detalle.textContent =
    `Duración: ${duracion} minutos · ` +
    `Finaliza a las ${formatoHora(fin)} · ` +
    `Precio ilustrativo: $${precio}`;
}

// Mostrar las reservas de demostración.
function renderCitas() {
  lista.replaceChildren();

  if (citas.length === 0) {
    const parrafo = document.createElement('p');

    parrafo.textContent =
      'Todavía no hay citas de demostración.';

    lista.append(parrafo);
    return;
  }

  for (const cita of citas) {
    const articulo = document.createElement('article');
    const contenido = document.createElement('div');

    const titulo = document.createElement('strong');

    titulo.textContent =
      `${cita.nombre} · ${cita.fecha}`;

    const informacion = document.createElement('p');

    informacion.textContent =
      `${formatoHora(cita.inicio)}–` +
      `${formatoHora(cita.fin)} · ` +
      `${cita.modalidad} · ${cita.estado}`;

    contenido.append(titulo, informacion);
    articulo.append(contenido);

    // Solo pueden cancelarse citas confirmadas.
    if (cita.estado === 'CONFIRMADA') {
      const boton = document.createElement('button');

      boton.type = 'button';
      boton.className = 'boton secundario';
      boton.textContent = 'Cancelar demostración';

      boton.addEventListener('click', () => {
        cita.estado = 'CANCELADA';

        renderCitas();
        actualizarHorarios();

        comunicar('Cita de demostración cancelada.');
      });

      articulo.append(boton);
    }

    lista.append(articulo);
  }
}

// Mostrar mensajes de éxito o error.
function comunicar(texto, esError = false) {
  mensaje.textContent = texto;

  mensaje.className =
    `mensaje ${esError ? 'error' : 'exito'}`;
}

// Confirmar una cita.
form.addEventListener('submit', event => {
  event.preventDefault();

  comunicar('');

  if (!form.reportValidity() || !horaSelect.value) {
    comunicar(
      'Completa los datos y selecciona una hora válida.',
      true
    );
    return;
  }

  const nombre = document
    .querySelector('#nombre')
    .value.trim();

  const telefono = document
    .querySelector('#telefono')
    .value.trim();

  if (
    nombre.length < 3 ||
    !/^\+?[0-9 -]{7,20}$/.test(telefono)
  ) {
    comunicar(
      'Revisa el nombre y el teléfono.',
      true
    );
    return;
  }

  const inicio = enMinutos(horaSelect.value);
  const duracion = Number(servicioSelect.value);
  const fin = inicio + duracion;
  const fecha = fechaInput.value;

  const ocupado = [
    ...ejemplosOcupados,
    ...citas
  ].some(c =>
    c.fecha === fecha &&
    c.estado !== 'CANCELADA' &&
    cruza(inicio, fin, c)
  );

  if (ocupado) {
    comunicar(
      'Ese horario ya está ocupado. Selecciona otro.',
      true
    );

    actualizarHorarios();
    return;
  }

  // Guardar en memoria, no en Firebase.
  citas.push({
    nombre,
    fecha,
    inicio,
    fin,
    modalidad: modalidadSelect.value,
    estado: 'CONFIRMADA'
  });

  comunicar(
    'Cita de demostración creada. No se guardó en Firebase.'
  );

  renderCitas();
  actualizarHorarios();
});

// Eventos de los campos.
fechaInput.addEventListener('change', () => {
  comunicar('');
  actualizarHorarios();
});

servicioSelect.addEventListener(
  'change',
  actualizarHorarios
);

modalidadSelect.addEventListener(
  'change',
  actualizarDetalle
);

horaSelect.addEventListener(
  'change',
  actualizarDetalle
);

// Cargar datos iniciales.
renderCitas();
actualizarHorarios();
