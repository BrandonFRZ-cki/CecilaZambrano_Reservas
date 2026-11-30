# Cecilia Zambrano | Sistema de Reservas

Aplicación web para la gestión de citas de masoterapia y quiropráctica, desarrollada como proyecto académico de la asignatura **Programación de Plataformas Web**.

El sistema permite que los clientes consulten la disponibilidad y agenden citas en línea, mientras que el administrador gestiona clientes, servicios, reservas y horarios de atención.

## Aplicación web

**[Acceder al sistema de reservas](https://cecila-zambrano-reservas.vercel.app/)**

**Repositorio:** [CecilaZambrano_Reservas](https://github.com/BrandonFRZ-cki/CecilaZambrano_Reservas)

## 1. Tecnologías utilizadas

| Tecnología | Utilización |
|---|---|
| Angular 22 | Desarrollo del frontend |
| TypeScript | Lógica y tipado de la aplicación |
| HTML y CSS | Estructura y diseño adaptable |
| Firebase Authentication | Autenticación de usuarios |
| Cloud Firestore | Base de datos NoSQL |
| Firestore Security Rules | Validación de accesos y operaciones |
| Firebase Emulator Suite | Pruebas de reglas de seguridad |
| Vitest | Pruebas automatizadas |
| Git y GitHub | Control de versiones y colaboración |
| Vercel | Despliegue de la aplicación |

La aplicación utiliza Angular y Firebase como arquitectura principal. Las reservas se gestionan mediante transacciones de Firestore y no requieren una API propia para su funcionamiento actual.

## 2. Funcionalidades principales

### Gestión de usuarios

- Registro de clientes con nombre, teléfono y contraseña, con correo electrónico opcional.
- Inicio de sesión mediante correo o número de teléfono y contraseña.
- Autenticación mediante cuenta de Google.
- Formulario para completar la información de contacto después del acceso con Google.
- Reserva como invitado mediante autenticación anónima de Firebase.
- Control de acceso según los roles `ADMIN` y `CLIENTE`.
- Protección de rutas mediante guards de Angular.

### Reserva de citas

- Consulta del catálogo de servicios activos.
- Selección de modalidad: consultorio o domicilio.
- Calendario con fechas disponibles.
- Consulta de horarios libres y ocupados.
- Intervalos de selección de 15 minutos.
- Cálculo del horario de finalización según la duración del servicio.
- Visualización del precio correspondiente a la modalidad.
- Confirmación de reservas.
- Cancelación de citas permitidas.
- Historial de reservas del cliente.

Las reservas utilizan los siguientes estados:

| Estado | Descripción |
|---|---|
| `CONFIRMADA` | Cita registrada y vigente |
| `CANCELADA` | Cita anulada |
| `ATENDIDA` | Cita que ya fue atendida |

### Panel de administración

El administrador dispone de las siguientes funciones:

**Tablero principal**
- Resumen de citas del día.
- Próximas reservas.
- Cantidad de clientes.
- Indicadores mensuales relacionados con las citas.
- Acceso a los módulos administrativos.

**Gestión de clientes**
- Consulta y búsqueda de clientes.
- Identificación de clientes registrados y fichas sin cuenta.
- Creación y edición de fichas de clientes.
- Conservación de información necesaria para el historial.

**Gestión de servicios**
- Registro de servicios.
- Edición de nombre y descripción.
- Configuración de duración y precios.
- Activación y desactivación de servicios.
- Conservación de servicios históricos.

**Gestión de disponibilidad**
- Configuración del horario semanal.
- Apertura y cierre de días de atención.
- Bloqueo de fechas completas.
- Bloqueo de franjas horarias.
- Comprobación de reservas afectadas por cambios de disponibilidad.

**Administración de reservas**
- Consulta de las citas registradas.
- Filtros de fecha y estado.
- Cancelación de reservas.
- Marcación de citas como atendidas.
- Registro de citas a nombre de clientes seleccionados.
- Auditoría de inconsistencias.
- Vista previa de migración de horarios.

## 3. Control de horarios y reservas simultáneas

El sistema utiliza bloques de **15 minutos** para representar la ocupación de la terapeuta.

Cada bloque tiene un identificador determinista formado por el recurso, la fecha y la hora.

Ejemplo de una cita de 10:00 a 11:00:

```text
cecilia_2026-12-01_1000
cecilia_2026-12-01_1015
cecilia_2026-12-01_1030
cecilia_2026-12-01_1045
```

El servicio `ReservasSeguras` utiliza transacciones de Cloud Firestore para comprobar la ocupación y registrar los documentos relacionados con la reserva.

Las reglas de Firestore restringen las operaciones de lectura y escritura de acuerdo con la identidad del usuario, su rol y los datos de la reserva.

El proyecto también contiene herramientas de auditoría para detectar inconsistencias y preparar la migración de reservas antiguas.

## 4. Base de datos

La aplicación utiliza Cloud Firestore, una base de datos NoSQL orientada a documentos.

Entre sus principales colecciones se encuentran:

| Colección | Propósito |
|---|---|
| `usuarios` | Perfiles de usuarios registrados |
| `clientes` | Fichas creadas por el administrador |
| `servicios` | Catálogo de servicios |
| `reservas` | Información e historial de citas |
| `horariosOcupados` | Ocupaciones vinculadas a las reservas |
| `bloquesOcupados` | Intervalos de 15 minutos reservados |
| `bloqueos` | Días y franjas no disponibles |
| `configuracion` | Configuración del horario de atención |

Los datos personales de las reservas y clientes se mantienen separados de la información pública utilizada para consultar disponibilidad.

## 5. Estructura principal del proyecto

```text
CecilaZambrano_Reservas/
├── public/
├── scripts/
│   └── generar-environment.mjs
├── src/
│   ├── app/
│   │   ├── guards/
│   │   ├── models/
│   │   ├── pages/
│   │   │   ├── landing/
│   │   │   ├── login/
│   │   │   ├── registro/
│   │   │   ├── completar-perfil/
│   │   │   ├── panel/
│   │   │   ├── agendar/
│   │   │   ├── mis-reservas/
│   │   │   ├── tablero/
│   │   │   ├── clientes/
│   │   │   ├── servicios-admin/
│   │   │   ├── disponibilidad/
│   │   │   └── administrar-reservas/
│   │   ├── services/
│   │   ├── shared/
│   │   ├── utils/
│   │   ├── app.routes.ts
│   │   └── firebase.ts
│   └── environments/
│       └── environment.example.ts
├── firebase.json
├── firestore.rules
├── angular.json
├── package.json
├── package-lock.json
├── vercel.json
└── README.md
```

## 6. Requisitos para ejecutar el proyecto

Se necesita:

- Node.js 22.x.
- npm.
- Angular CLI compatible con Angular 22.
- Un proyecto Firebase configurado.
- Acceso a las credenciales de configuración de la aplicación web de Firebase.

## 7. Instalación y ejecución local

### Clonar el repositorio

```bash
git clone https://github.com/BrandonFRZ-cki/CecilaZambrano_Reservas.git
```

Entrar al proyecto:

```bash
cd CecilaZambrano_Reservas
```

### Instalar dependencias

```bash
npm ci
```

### Configurar Firebase

Copiar el archivo:

```text
src/environments/environment.example.ts
```

Como:

```text
src/environments/environment.ts
```

Completar los datos de Firebase correspondientes al proyecto:

```typescript
export const environment = {
  production: false,
  firebaseConfig: {
    apiKey: 'TU_API_KEY',
    authDomain: 'TU_AUTH_DOMAIN',
    projectId: 'TU_PROJECT_ID',
    storageBucket: 'TU_STORAGE_BUCKET',
    messagingSenderId: 'TU_MESSAGING_SENDER_ID',
    appId: 'TU_APP_ID'
  }
};
```

El archivo `environment.ts` está excluido de Git mediante `.gitignore`.

**No agregar credenciales privadas de servicio ni contraseñas al repositorio.**

### Iniciar Angular

```bash
npm start
```

Abrir:

```text
http://localhost:4200/
```

## 8. Compilación

Para generar la versión de producción:

```bash
npm run build
```

El comando ejecuta previamente `scripts/generar-environment.mjs`, encargado de preparar la configuración de Firebase.

Los archivos compilados se generan en:

```text
dist/app-cecilia-zambrano/browser
```

## 9. Variables de entorno para Vercel

El despliegue utiliza las siguientes variables:

```text
FIREBASE_API_KEY
FIREBASE_AUTH_DOMAIN
FIREBASE_PROJECT_ID
FIREBASE_STORAGE_BUCKET
FIREBASE_MESSAGING_SENDER_ID
FIREBASE_APP_ID
```

Estas variables deben configurarse en el proyecto correspondiente de Vercel.

`vercel.json` contiene la configuración de compilación, el directorio de salida y las reglas de enrutamiento para Angular y la integración con Firebase Authentication.

## 10. Pruebas

El proyecto cuenta con pruebas automatizadas de Angular y de diferentes módulos de la aplicación.

Para ejecutar las pruebas:

```bash
npm test -- --watch=false
```

Para comprobar la compilación:

```bash
npm run build
```

También se incluyen pruebas de reglas de Firestore con el emulador, destinadas a validar permisos y operaciones de la base de datos.

Las comprobaciones automatizadas deben complementarse con pruebas funcionales del sistema desplegado.

## 11. Seguridad

El proyecto implementa controles como:

- Autenticación mediante Firebase Authentication.
- Roles de cliente y administrador.
- Guards para proteger rutas de Angular.
- Reglas de seguridad de Cloud Firestore.
- Restricciones de acceso a perfiles y datos personales.
- Validaciones para crear y cancelar reservas.
- Transacciones para gestionar bloques ocupados.
- Pruebas de reglas de seguridad mediante el emulador.

Los guards protegen la navegación, mientras que las reglas de Firestore constituyen la protección de acceso a la base de datos.

## 12. Despliegue

La aplicación se encuentra desplegada en Vercel:

**https://cecila-zambrano-reservas.vercel.app/**

El proyecto está conectado a GitHub para mantener el código fuente y facilitar las actualizaciones.

Antes de utilizarlo con clientes reales, deben verificarse el despliegue activo, las reglas publicadas de Firestore y los flujos de reserva y cancelación.

## 13. Desarrollo y colaboración

El proyecto utiliza Git y GitHub para organizar los cambios.

El flujo de colaboración incluye:

1. Creación de ramas para nuevas funcionalidades o correcciones.
2. Implementación y pruebas locales.
3. Registro de cambios mediante commits.
4. Publicación de las ramas en GitHub.
5. Revisión del código mediante Pull Requests.
6. Integración de cambios en `main`.

Entre los desarrollos realizados se encuentran la autenticación, administración de reservas, disponibilidad, prevención de conflictos horarios, diseño de interfaces y configuración de despliegue.

## 14. Estado del proyecto

El repositorio incluye los módulos principales de reserva, autenticación y administración.

También se han incorporado herramientas de pruebas, auditoría, configuración de datos de demostración y mejoras de interfaz.

La disponibilidad y la seguridad deben comprobarse en el entorno desplegado antes de considerar la aplicación validada para uso productivo.

## 15. Equipo de desarrollo

- **Erick Yunga**
- **Brandon Rivera**

Proyecto académico desarrollado para la asignatura **Programación de Plataformas Web**.

---

**Cecilia Zambrano — Sistema de Reservas**

Aplicación web para organizar citas, clientes, servicios y horarios de atención.