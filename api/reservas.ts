
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp
} from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function appAdmin() {
  if (getApps().length) {
    return getApps()[0];
  }

  const json = process.env['FIREBASE_SERVICE_ACCOUNT_JSON'];

  if (json) {
    return initializeApp({
      credential: cert(JSON.parse(json))
    });
  }

  // Solo para desarrollo local con credenciales
  // de aplicación configuradas explícitamente.
  return initializeApp({
    credential: applicationDefault()
  });
}

// Forma de los documentos que lee la API (Firestore los devuelve sin tipo).
interface DatosServicio {
  activo?: boolean;
  duracionMinutos?: number;
  precioConsultorio?: number;
  precioDomicilio?: number;
}

interface HorarioDia {
  abierto: boolean;
  inicio: string;
  fin: string;
}

// Horario por defecto si el administrador aún no configuró uno: lunes a sábado, 08:00–21:00.
const HORARIO_DEFECTO: Record<string, HorarioDia> = {
  '0': { abierto: false, inicio: '08:00', fin: '21:00' },
  '1': { abierto: true, inicio: '08:00', fin: '21:00' },
  '2': { abierto: true, inicio: '08:00', fin: '21:00' },
  '3': { abierto: true, inicio: '08:00', fin: '21:00' },
  '4': { abierto: true, inicio: '08:00', fin: '21:00' },
  '5': { abierto: true, inicio: '08:00', fin: '21:00' },
  '6': { abierto: true, inicio: '08:00', fin: '21:00' }
};

interface DatosCliente {
  nombre?: string;
  telefono?: string;
  rol?: string;
}

interface DatosReserva {
  clienteId: string;
  recursoId: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: string;
}

function aMinutos(hora: string): number {
  if (!/^\d{2}:\d{2}$/.test(hora)) {
    throw new Error('HORA_INVALIDA');
  }

  const [horas, minutos] = hora.split(':').map(Number);

  if (horas > 23 || minutos > 59) {
    throw new Error('HORA_INVALIDA');
  }

  return horas * 60 + minutos;
}

function generarBloques(
  recursoId: string,
  fecha: string,
  inicio: number,
  duracion: number
): string[] {
  const ids: string[] = [];

  for (
    let minuto = inicio;
    minuto < inicio + duracion;
    minuto += 15
  ) {
    const hora = String(Math.floor(minuto / 60)).padStart(2, '0');
    const min = String(minuto % 60).padStart(2, '0');

    ids.push(`${recursoId}_${fecha}_${hora}${min}`);
  }

  return ids;
}

function validarFecha(fecha: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error('FECHA_INVALIDA');
  }

  const dia = new Date(`${fecha}T00:00:00.000Z`);

  // Los días de atención se validan con el horario configurado (configuracion/horario).
  if (
    Number.isNaN(dia.getTime()) ||
    dia.toISOString().slice(0, 10) !== fecha
  ) {
    throw new Error('FECHA_INVALIDA');
  }
}

function texto(valor: unknown, limite: number): string {
  return typeof valor === 'string'
    ? valor.trim().slice(0, limite)
    : '';
}

function responderError(error: unknown): {
  status: number;
  mensaje: string;
} {
  const codigo = error instanceof Error
    ? error.message
    : 'ERROR_INTERNO';

  // Token inválido, vencido o revocado (errores de Firebase Auth).
  const codigoFirebase = (error as { code?: unknown })?.code;

  if (typeof codigoFirebase === 'string' && codigoFirebase.startsWith('auth/')) {
    return {
      status: 401,
      mensaje: 'Tu sesión no es válida o expiró. Vuelve a iniciar sesión.'
    };
  }

  if (codigo === 'HORARIO_OCUPADO') {
    return {
      status: 409,
      mensaje: 'Ese horario ya no está disponible.'
    };
  }

  if (codigo === 'NO_AUTORIZADO') {
    return {
      status: 403,
      mensaje: 'No estás autorizado.'
    };
  }

  if (codigo === 'RESERVA_NO_EXISTE') {
    return {
      status: 404,
      mensaje: 'Reserva no encontrada.'
    };
  }

  // Mensajes comprensibles para el usuario.
  const mensajes: Record<string, string> = {
    FECHA_INVALIDA: 'La fecha no es válida.',
    HORA_INVALIDA: 'La hora no es válida.',
    FUERA_DE_HORARIO: 'Ese horario está fuera de la atención o bloqueado. Elige otro.',
    DATOS_INVALIDOS: 'Faltan datos o no son válidos.',
    SERVICIO_NO_DISPONIBLE: 'El servicio ya no está disponible.',
    CLIENTE_NO_EXISTE: 'El cliente seleccionado no existe.',
    RESERVA_NO_CONFIRMADA: 'La reserva ya no está confirmada.'
  };

  if (mensajes[codigo]) {
    return { status: 400, mensaje: mensajes[codigo] };
  }

  if ([
    'FECHA_INVALIDA',
    'HORA_INVALIDA',
    'FUERA_DE_HORARIO',
    'DATOS_INVALIDOS',
    'SERVICIO_NO_DISPONIBLE',
    'CLIENTE_NO_EXISTE',
    'RESERVA_NO_CONFIRMADA'
  ].includes(codigo)) {
    return {
      status: 400,
      mensaje: codigo
    };
  }

  console.error('Error de API de reservas:', error);

  return {
    status: 500,
    mensaje: 'No se pudo completar la operación.'
  };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Método no permitido'
    });
  }

  try {
    const encabezado = req.headers.authorization;

    const token = encabezado?.startsWith('Bearer ')
      ? encabezado.slice(7)
      : '';

    if (!token) {
      return res.status(401).json({
        error: 'Inicia sesión para continuar.'
      });
    }

    const app = appAdmin();
    const usuario = await getAuth(app).verifyIdToken(token, true);
    const db = getFirestore(app);
    const datos = req.body ?? {};

    // ==============================================
    // CREAR RESERVA
    // ==============================================

    if (datos.accion === 'crear') {
      const {
        servicioId,
        fecha,
        horaInicio,
        modalidad
      } = datos;

      if (
        typeof servicioId !== 'string' ||
        !servicioId ||
        typeof fecha !== 'string' ||
        typeof horaInicio !== 'string' ||
        !['CONSULTORIO', 'DOMICILIO'].includes(modalidad)
      ) {
        throw new Error('DATOS_INVALIDOS');
      }

      validarFecha(fecha);

      const inicio = aMinutos(horaInicio);

      const esAnonimo =
        usuario.firebase.sign_in_provider === 'anonymous';

      const invitadoNombre = texto(datos.invitadoNombre, 80);
      const invitadoTelefono = texto(datos.invitadoTelefono, 20);

      if (
        esAnonimo &&
        (
          invitadoNombre.length < 3 ||
          !/^\+?[0-9\s-]{7,20}$/.test(invitadoTelefono)
        )
      ) {
        throw new Error('DATOS_INVALIDOS');
      }

      // Reserva hecha por el administrador a nombre de un cliente.
      const paraTipo = datos.paraTipo;
      const paraId = texto(datos.paraId, 160);
      const reservaParaOtro = paraTipo !== undefined;

      if (
        reservaParaOtro &&
        (!['REGISTRADO', 'FICHA'].includes(paraTipo) || !paraId || esAnonimo)
      ) {
        throw new Error('DATOS_INVALIDOS');
      }

      const reservaRef = db.collection('reservas').doc();
      const servicioRef = db.collection('servicios').doc(servicioId);

      const id = await db.runTransaction(async transaccion => {
        // Datos del cliente para quien se reserva. Por defecto, quien llama.
        let clienteId = usuario.uid;
        let datosCliente: Record<string, unknown> = {
          tipoCliente: esAnonimo ? 'INVITADO' : 'REGISTRADO'
        };

        if (reservaParaOtro) {
          // Solo el administrador puede reservar para otra persona (se verifica en el servidor).
          const perfilLlamador = await transaccion.get(
            db.collection('usuarios').doc(usuario.uid)
          );

          if (perfilLlamador.data()?.['rol'] !== 'ADMIN') {
            throw new Error('NO_AUTORIZADO');
          }

          const clienteDoc = await transaccion.get(
            paraTipo === 'FICHA'
              ? db.collection('clientes').doc(paraId)
              : db.collection('usuarios').doc(paraId)
          );

          const cliente = clienteDoc.data() as DatosCliente | undefined;

          if (!clienteDoc.exists || !cliente || cliente.rol === 'ADMIN') {
            throw new Error('CLIENTE_NO_EXISTE');
          }

          // Las fichas no tienen cuenta: su clienteId lleva prefijo para no confundirse con un uid.
          clienteId = paraTipo === 'FICHA' ? `ficha_${paraId}` : paraId;
          datosCliente = {
            tipoCliente: paraTipo,
            clienteNombre: cliente.nombre ?? '',
            clienteTelefono: cliente.telefono ?? '',
            creadaPor: usuario.uid,
            ...(paraTipo === 'FICHA' ? { fichaClienteId: paraId } : {})
          };
        }

        const servicioDoc = await transaccion.get(servicioRef);
        const servicio = servicioDoc.data() as DatosServicio | undefined;

        if (!servicioDoc.exists || !servicio?.activo) {
          throw new Error('SERVICIO_NO_DISPONIBLE');
        }

        const duracion = servicio.duracionMinutos;

        if (duracion !== 45 && duracion !== 60) {
          throw new Error('SERVICIO_NO_DISPONIBLE');
        }

        // Horario configurado por el administrador (hora de Ecuador, UTC-5).
        const horarioDoc = await transaccion.get(
          db.collection('configuracion').doc('horario')
        );
        const dias = (horarioDoc.data()?.['dias'] ?? HORARIO_DEFECTO) as Record<string, HorarioDia>;
        const diaSemana = new Date(`${fecha}T12:00:00Z`).getUTCDay();
        const dia = dias[String(diaSemana)] ?? HORARIO_DEFECTO[String(diaSemana)];

        if (
          !dia?.abierto ||
          inicio % 15 !== 0 ||
          inicio < aMinutos(dia.inicio) ||
          inicio + duracion > aMinutos(dia.fin) ||
          Date.parse(`${fecha}T${horaInicio}:00-05:00`) <= Date.now()
        ) {
          throw new Error('FUERA_DE_HORARIO');
        }

        // Bloqueos del día (vacaciones, feriados o franjas ocupadas).
        const bloqueos = await transaccion.get(
          db.collection('bloqueos').where('fecha', '==', fecha)
        );

        for (const documento of bloqueos.docs) {
          const bloqueo = documento.data() as { horaInicio?: string; horaFin?: string };

          if (
            !bloqueo.horaInicio ||
            !bloqueo.horaFin ||
            (inicio < aMinutos(bloqueo.horaFin) && inicio + duracion > aMinutos(bloqueo.horaInicio))
          ) {
            throw new Error('FUERA_DE_HORARIO');
          }
        }

        const recursoId = 'cecilia';

        const referencias = generarBloques(
          recursoId,
          fecha,
          inicio,
          duracion
        ).map(idBloque =>
          db.collection('bloquesOcupados').doc(idBloque)
        );

        // Comprobar también reservas anteriores.
        // Esto permite trabajar sin migrarlas todavía.
        const anteriores = await transaccion.get(
          db.collection('reservas')
            .where('fecha', '==', fecha)
            .where('recursoId', '==', recursoId)
        );

        for (const documento of anteriores.docs) {
          const reservaAnterior = documento.data() as DatosReserva;

          if (
            reservaAnterior.estado !== 'CONFIRMADA' &&
            reservaAnterior.estado !== 'ATENDIDA'
          ) {
            continue;
          }

          let inicioAnterior: number;
          let finAnterior: number;

          try {
            inicioAnterior = aMinutos(reservaAnterior.horaInicio);
            finAnterior = aMinutos(reservaAnterior.horaFin);
          } catch {
            throw new Error('HORARIO_OCUPADO');
          }

          if (
            inicio < finAnterior &&
            inicio + duracion > inicioAnterior
          ) {
            throw new Error('HORARIO_OCUPADO');
          }
        }

        const snapshots = await Promise.all(
          referencias.map(ref => transaccion.get(ref))
        );

        if (snapshots.some(snapshot => snapshot.exists)) {
          throw new Error('HORARIO_OCUPADO');
        }

        const finMinutos = inicio + duracion;

        const horaFin =
          `${String(Math.floor(finMinutos / 60)).padStart(2, '0')}:` +
          `${String(finMinutos % 60).padStart(2, '0')}`;

        const precio = modalidad === 'CONSULTORIO'
          ? servicio.precioConsultorio
          : servicio.precioDomicilio;

        if (
          typeof precio !== 'number' ||
          !Number.isFinite(precio) ||
          precio < 0
        ) {
          throw new Error('SERVICIO_NO_DISPONIBLE');
        }

        const reserva: Record<string, unknown> = {
          clienteId,
          servicioId,
          recursoId,
          fecha,
          horaInicio,
          horaFin,
          modalidad,
          precio,
          estado: 'CONFIRMADA',
          ...datosCliente,
          creadaEn: new Date()
        };

        if (esAnonimo) {
          reserva['invitadoNombre'] = invitadoNombre;
          reserva['invitadoTelefono'] = invitadoTelefono;
        }

        transaccion.create(reservaRef, reserva);

        referencias.forEach((referencia, indice) => {
          const minuto = inicio + indice * 15;

          const horaBloque =
            `${String(Math.floor(minuto / 60)).padStart(2, '0')}:` +
            `${String(minuto % 60).padStart(2, '0')}`;

          transaccion.create(referencia, {
            reservaId: reservaRef.id,
            recursoId,
            fecha,
            horaInicio: horaBloque
          });
        });

        // Mantener compatibilidad con la auditoría actual.
        transaccion.create(
          db.collection('horariosOcupados').doc(reservaRef.id),
          {
            recursoId,
            fecha,
            horaInicio,
            horaFin
          }
        );

        return reservaRef.id;
      });

      return res.status(201).json({ id });
    }

    // ==============================================
    // CANCELAR RESERVA
    // ==============================================

    if (datos.accion === 'cancelar') {
      const reservaId = texto(datos.reservaId, 160);

      if (!reservaId) {
        throw new Error('DATOS_INVALIDOS');
      }

      await db.runTransaction(async transaccion => {
        const referencia = db.collection('reservas').doc(reservaId);
        const snapshot = await transaccion.get(referencia);

        if (!snapshot.exists) {
          throw new Error('RESERVA_NO_EXISTE');
        }

        const reserva = snapshot.data() as DatosReserva;

        const adminSnapshot = await transaccion.get(
          db.collection('usuarios').doc(usuario.uid)
        );

        const esAdmin =
          usuario.firebase.sign_in_provider !== 'anonymous' &&
          adminSnapshot.data()?.['rol'] === 'ADMIN';

        if (
          !esAdmin &&
          reserva.clienteId !== usuario.uid
        ) {
          throw new Error('NO_AUTORIZADO');
        }

        if (reserva.estado !== 'CONFIRMADA') {
          throw new Error('RESERVA_NO_CONFIRMADA');
        }

        if (
          !esAdmin &&
          Date.parse(
            `${reserva.fecha}T${reserva.horaInicio}:00-05:00`
          ) <= Date.now()
        ) {
          throw new Error('NO_AUTORIZADO');
        }

        const inicio = aMinutos(reserva.horaInicio);

        const duracion =
          aMinutos(reserva.horaFin) - inicio;

        const ids = generarBloques(
          reserva.recursoId,
          reserva.fecha,
          inicio,
          duracion
        );

        const referencias = ids.map(id =>
          db.collection('bloquesOcupados').doc(id)
        );

        const snapshots = await Promise.all(
          referencias.map(ref => transaccion.get(ref))
        );

        if (
          snapshots.some(snapshot =>
            snapshot.exists &&
            snapshot.data()?.['reservaId'] !== reservaId
          )
        ) {
          throw new Error('HORARIO_OCUPADO');
        }

        transaccion.update(referencia, {
          estado: 'CANCELADA'
        });

        referencias.forEach((ref, indice) => {
          if (snapshots[indice].exists) {
            transaccion.delete(ref);
          }
        });

        transaccion.delete(
          db.collection('horariosOcupados').doc(reservaId)
        );
      });

      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({
      error: 'Acción desconocida'
    });

  } catch (error) {
    const respuesta = responderError(error);

    return res.status(respuesta.status).json({
      error: respuesta.mensaje
    });
  }
}
