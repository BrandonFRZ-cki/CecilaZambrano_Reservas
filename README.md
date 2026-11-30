
<div align="center">

<img src="public/logo.png" alt="Logo de Cecilia Zambrano" width="250">

# Cecilia Zambrano — Sistema de Reservas

**Proyecto académico | Programación de Plataformas Web | Fase I**

Aplicación web para la gestión de citas de masoterapia y quiropráctica, desarrollada con Angular y Firebase.

[Ver aplicación](https://cecila-zambrano-reservas.vercel.app/) |
[Repositorio GitHub](https://github.com/BrandonFRZ-cki/CecilaZambrano_Reservas)

</div>


## 1. Integrantes

| Integrante | Participación |
|---|---|
| Erick Yunga | Desarrollo de funcionalidades de autenticación, reservas, bloques horarios, auditoría y documentación |
| Brandon Rivera | Desarrollo de funcionalidades administrativas, disponibilidad, interfaces, pruebas y configuración del despliegue |

Los cambios individuales pueden consultarse en el historial de commits y Pull Requests del repositorio. La distribución detallada de responsabilidades y evidencias se documentará para la sustentación.

## 2. Contexto y problemática

Los negocios que administran citas mediante llamadas, mensajes o registros manuales pueden presentar problemas de disponibilidad, pérdida de información y reservas superpuestas.

Cecilia Zambrano requiere organizar los horarios de atención y facilitar a sus clientes la reserva de servicios de masoterapia y quiropráctica.

La aplicación busca centralizar el proceso de reserva y proporcionar herramientas de administración.

### Objetivo general

Desarrollar una aplicación web para gestionar servicios, clientes, disponibilidad y reservas mediante Angular y Firebase.

### Objetivos específicos

- Facilitar la consulta de servicios y horarios disponibles.
- Permitir la creación y cancelación de reservas.
- Implementar autenticación y autorización por roles.
- Evitar la ocupación simultánea de un mismo horario.
- Centralizar la gestión administrativa.
- Mantener los datos persistidos en Cloud Firestore.
- Publicar la aplicación para su acceso desde navegadores web.

## 3. Tecnologías y versiones

| Tecnología | Versión o especificación |
|---|---|
| Angular | 22 |
| TypeScript | 6.0.x |
| Node.js | 22.x |
| npm | Versión declarada en `package.json` |
| Firebase JavaScript SDK | 13.4.x |
| Cloud Firestore | Servicio NoSQL administrado |
| Firebase Authentication | Servicio de autenticación |
| Firebase Security Rules | Reglas de autorización |
| Vitest | 5.x |
| HTML5 y CSS3 | Interfaz web |
| Git y GitHub | Control de versiones |
| Vercel | Publicación del frontend |

Las versiones exactas resueltas durante la instalación se encuentran en `package-lock.json`.

## 4. Arquitectura del sistema

La Fase I utiliza una arquitectura basada en servicios:

```text
Usuario
   |
   v
Aplicación Angular
   |
   +--- Componentes y rutas
   |
   +--- Guards de acceso
   |
   +--- Servicios Angular
          |
          +--- Firebase Authentication
          |
          +--- Cloud Firestore
                 |
                 +--- Reglas de seguridad
                 +--- Transacciones de reservas
                 +--- Persistencia de documentos
```

Angular gestiona la interfaz, los formularios y la navegación. Firebase Authentication identifica a los usuarios. Firestore almacena los datos y sus reglas controlan el acceso.

La creación y cancelación de reservas utilizan el servicio `ReservasSeguras`, basado en transacciones de Firestore.

No se requiere una API REST propia para el funcionamiento de la Fase I.

## 5. Roles y tipos de usuario

### Visitante

Puede consultar la información pública y acceder al proceso de reserva sin crear una cuenta tradicional.

### Cliente registrado

Puede iniciar sesión, consultar servicios, reservar citas, revisar sus reservas y cancelar las permitidas.

### Administrador

Puede acceder al tablero administrativo y gestionar clientes, servicios, disponibilidad y reservas.

Los roles persistidos en los perfiles de usuario son `CLIENTE` y `ADMIN`. Las reservas también pueden registrar los tipos de cliente `REGISTRADO`, `INVITADO` y `FICHA`.

## 6. Funcionalidades implementadas

### 6.1. Autenticación

- Registro de clientes.
- Inicio de sesión mediante correo electrónico o teléfono y contraseña.
- Inicio de sesión con Google.
- Completar información de contacto.
- Autenticación anónima para reservas de invitados.
- Cierre de sesión.
- Guards de protección de rutas.
- Restricciones de acceso por roles.

### 6.2. Reservas

- Consulta de servicios activos.
- Selección de modalidad: consultorio o domicilio.
- Selección de fecha desde un calendario.
- Visualización de horarios disponibles.
- Intervalos de selección de 15 minutos.
- Cálculo del precio según la modalidad.
- Registro de reservas persistentes.
- Consulta del historial.
- Cancelación de reservas permitidas.
- Gestión de estados `CONFIRMADA`, `CANCELADA` y `ATENDIDA`.

### 6.3. Administración

**Tablero:** indicadores, próximas citas, agenda del día y accesos a los módulos.

**Clientes:** consulta, búsqueda, creación y edición de fichas de clientes sin cuenta.

**Servicios:** creación, consulta, edición, activación y desactivación de servicios.

**Disponibilidad:** configuración semanal de horarios y bloqueo de días o franjas horarias.

**Reservas:** filtros, consulta de citas, cancelación, marcado como atendida y registro de reservas para clientes seleccionados.

**Auditoría:** detección de inconsistencias y generación de vistas previas de migración de bloques.

## 7. Regla de disponibilidad

La aplicación maneja un recurso principal:

```text
recursoId: cecilia
```

El horario predeterminado es de lunes a sábado, entre 08:00 y 21:00, con domingo cerrado. El administrador puede modificar la disponibilidad.

La aplicación representa la ocupación mediante bloques de 15 minutos.

Ejemplo: una reserva de 10:00 a 11:00 utiliza cuatro bloques.

```text
cecilia_2026-12-01_1000
cecilia_2026-12-01_1015
cecilia_2026-12-01_1030
cecilia_2026-12-01_1045
```

Antes de confirmar una cita, el sistema comprueba los datos del servicio y los bloques correspondientes.

La creación y cancelación se implementan con transacciones de Firestore y reglas de seguridad que limitan las operaciones autorizadas.

Al cancelar una reserva se conserva el historial y se liberan los bloques correspondientes.

### Zona horaria

El negocio utiliza el horario de Ecuador continental:

**America/Guayaquil — UTC−05:00**

La fecha y la hora de la reserva deben interpretarse conforme al horario local del negocio.

## 8. Modelo de datos

El sistema utiliza Cloud Firestore, una base de datos NoSQL.

| Colección | Descripción |
|---|---|
| `usuarios` | Perfiles de clientes y administradores |
| `clientes` | Fichas de clientes sin cuenta |
| `servicios` | Servicios, precios, duración y estado |
| `reservas` | Citas y su historial |
| `horariosOcupados` | Intervalos ocupados asociados a citas |
| `bloquesOcupados` | Bloques de 15 minutos |
| `bloqueos` | Días o franjas no disponibles |
| `configuracion` | Horarios generales de atención |

### Modelo básico de una reserva

```typescript
interface Reserva {
  id?: string;
  clienteId: string;
  servicioId: string;
  recursoId: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  modalidad: 'CONSULTORIO' | 'DOMICILIO';
  precio: number;
  estado: 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA';
}
```

Los documentos pueden incorporar campos adicionales dependiendo del tipo de cliente, como datos de contacto de invitados o referencias a fichas administradas.

## 9. Mapa de navegación

### Rutas públicas

| Ruta | Función |
|---|---|
| `/` | Página principal |
| `/login` | Inicio de sesión |
| `/registro` | Registro de clientes |
| `/completar-perfil` | Completar información de contacto |
| `/agendar-invitado` | Reserva sin cuenta tradicional |

### Rutas de clientes

| Ruta | Función |
|---|---|
| `/cliente` | Panel del cliente |
| `/agendar` | Crear reserva |
| `/mis-reservas` | Consultar reservas |

### Rutas de administración

| Ruta | Función |
|---|---|
| `/admin` | Tablero principal |
| `/admin/clientes` | Gestión de clientes |
| `/admin/servicios` | Gestión de servicios |
| `/admin/disponibilidad` | Gestión de horarios |
| `/admin/agendar` | Agendar citas para clientes |
| `/administrar-reservas` | Administración de reservas |

Las rutas internas utilizan guards para restringir el acceso según la sesión y el rol.

## 10. Estructura del repositorio

```text
CecilaZambrano_Reservas/
├── datos-demo/
│   ├── LEEME.md
│   ├── cargar.mjs
│   └── package.json
├── pruebas-reglas/
│   ├── firebase.json
│   ├── prueba-reglas.mjs
│   └── package.json
├── public/
├── scripts/
│   └── generar-environment.mjs
├── src/
│   ├── app/
│   │   ├── guards/
│   │   ├── models/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── shared/
│   │   ├── utils/
│   │   ├── app.routes.ts
│   │   └── firebase.ts
│   └── environments/
│       └── environment.example.ts
├── angular.json
├── firebase.json
├── firestore.rules
├── package.json
├── package-lock.json
├── vercel.json
└── README.md
```

## 11. Instalación local

### Requisitos

- Node.js 22.x.
- npm.
- Git.
- Proyecto de Firebase configurado.

### Clonar el repositorio

```bash
git clone https://github.com/BrandonFRZ-cki/CecilaZambrano_Reservas.git
cd CecilaZambrano_Reservas
```

### Instalar dependencias

```bash
npm ci
```

### Configurar Firebase

Copiar:

```text
src/environments/environment.example.ts
```

A:

```text
src/environments/environment.ts
```

Agregar la configuración web del proyecto Firebase:

```typescript
export const environment = {
  production: false,
  firebaseConfig: {
    apiKey: 'TU_API_KEY',
    authDomain: 'TU_AUTH_DOMAIN',
    projectId: 'TU_PROJECT_ID',
    storageBucket: 'TU_STORAGE_BUCKET',
    messagingSenderId: 'TU_SENDER_ID',
    appId: 'TU_APP_ID'
  }
};
```

El archivo `environment.ts` está excluido del repositorio mediante `.gitignore`.

Nunca deben publicarse claves privadas de cuentas de servicio, contraseñas o credenciales administrativas.

### Ejecutar la aplicación

```bash
npm start
```

Abrir:

```text
http://localhost:4200/
```

## 12. Configuración de Firebase

Para reproducir el sistema se necesita:

1. Crear o utilizar un proyecto Firebase.
2. Registrar una aplicación web.
3. Configurar Firebase Authentication.
4. Habilitar los métodos de acceso utilizados por el proyecto.
5. Crear la base de datos Cloud Firestore.
6. Publicar las reglas de `firestore.rules`.
7. Configurar los datos iniciales necesarios para servicios y disponibilidad.

El repositorio contiene `firebase.json` y `.firebaserc`.

La publicación de reglas debe realizarla una persona autorizada. Antes de modificar reglas en una base de datos utilizada por otras personas, deben revisarse los posibles efectos sobre la aplicación existente.

## 13. Procedimiento de acceso

### Cliente registrado

1. Abrir la aplicación.
2. Seleccionar **Crear cuenta**.
3. Introducir los datos solicitados.
4. Iniciar sesión.
5. Acceder al panel del cliente.
6. Elegir un servicio, fecha y hora.
7. Confirmar la reserva.
8. Consultarla en **Mis reservas**.

También se puede iniciar sesión con Google y completar los datos de contacto solicitados.

### Invitado

1. Abrir la aplicación.
2. Seleccionar **Reservar sin cuenta**.
3. Elegir servicio, modalidad, fecha y hora.
4. Ingresar nombre y teléfono.
5. Confirmar la cita.

La aplicación utiliza una identidad anónima de Firebase para el flujo de invitado.

### Administrador

1. Iniciar sesión con una cuenta autorizada como `ADMIN`.
2. Acceder al tablero.
3. Consultar los módulos de clientes, servicios, disponibilidad y reservas.
4. Administrar los datos según los permisos asignados.

## 14. Asignación controlada de roles

El registro público crea perfiles con rol `CLIENTE`.

El rol `ADMIN` no debe asignarse desde formularios públicos ni por decisión del navegador.

La habilitación de una cuenta administrativa corresponde exclusivamente a los responsables autorizados del proyecto mediante una operación controlada en Firebase.

Las reglas de Firestore deben impedir que un cliente modifique su propio rol para obtener permisos administrativos.

Las credenciales de demostración deberán compartirse con el docente mediante un canal privado, nunca dentro de este README.

## 15. Pruebas

### Pruebas automatizadas de Angular

```bash
npm test -- --watch=false
```

### Compilación

```bash
npm run build
```

### Pruebas de reglas de Firestore

El repositorio incluye la carpeta `pruebas-reglas`, con pruebas ejecutadas mediante Firebase Emulator Suite.

Requisitos adicionales: Java y las dependencias de la carpeta.

```bash
cd pruebas-reglas
npm install
npm test
```

Los escenarios implementados en las pruebas incluyen:

- Creación de una reserva válida.
- Rechazo de horarios superpuestos.
- Reserva inmediatamente después de otra cita.
- Rechazo de fechas pasadas.
- Rechazo de precios manipulados.
- Restricciones de acceso a reservas ajenas.
- Cancelación y liberación de horarios.
- Operaciones permitidas para invitados.
- Restricciones de roles y estados.

Las pruebas automatizadas deben complementarse con comprobaciones manuales sobre la aplicación publicada.

## 16. Datos ficticios para demostración

El repositorio contiene la carpeta `datos-demo`, preparada para generar información ficticia.

Incluye fichas de clientes y reservas de distintos estados para escenarios de demostración.

El procedimiento de carga y eliminación está documentado en:

```text
datos-demo/LEEME.md
```

La carga se realiza mediante un script administrativo. Requiere credenciales privadas de Firebase que deben mantenerse fuera del repositorio.

Los scripts de demostración no deben ejecutarse sobre una base de datos productiva sin autorización y revisión previa.

## 17. Despliegue en Vercel

**URL:** https://cecila-zambrano-reservas.vercel.app/

La aplicación Angular se publica mediante Vercel.

El archivo `vercel.json` configura el proceso de compilación, el directorio de salida y la navegación de la aplicación.

El script `scripts/generar-environment.mjs` utiliza las siguientes variables:

```text
FIREBASE_API_KEY
FIREBASE_AUTH_DOMAIN
FIREBASE_PROJECT_ID
FIREBASE_STORAGE_BUCKET
FIREBASE_MESSAGING_SENDER_ID
FIREBASE_APP_ID
```

Estas variables deben configurarse en el proyecto de Vercel.

## 18. Seguridad y persistencia

La aplicación utiliza:

- Autenticación mediante Firebase.
- Autorización por roles.
- Restricciones sobre reservas ajenas.
- Reglas de acceso de Cloud Firestore.
- Validación de estados de reserva.
- Transacciones y bloques horarios.
- Separación de datos personales y disponibilidad pública.

La información se almacena en Cloud Firestore, no únicamente en memoria o en el almacenamiento local del navegador.

Los guards de Angular controlan la navegación; la autorización de acceso a datos corresponde a las reglas de Firestore.

## 19. Limitaciones conocidas

Esta implementación corresponde a la **Fase I** del proyecto.

Las principales limitaciones y consideraciones son:

- Se requiere conexión a Internet para utilizar Firebase.
- El sistema contempla un recurso principal de atención: `cecilia`.
- El acceso de invitados no ofrece las mismas funciones de historial que una cuenta registrada.
- El funcionamiento depende de la configuración correcta de Authentication, Firestore, índices y reglas publicadas.
- Los datos de demostración no deben confundirse con información real de pacientes o clientes.
- La auditoría y la vista previa de migración permiten identificar determinados problemas, pero no sustituyen la validación completa de todos los documentos de la base de datos.
- La migración a Ionic, Spring Boot y PostgreSQL corresponde a la Fase II.
- Las operaciones críticas y el despliegue deben someterse a pruebas funcionales antes de su uso real.

Los errores detectados en pruebas de usabilidad o integración deberán documentarse junto con las correcciones realizadas.

## 20. Organización del desarrollo

Se utilizó GitHub para gestionar el trabajo mediante ramas, commits y Pull Requests.

El desarrollo incluyó autenticación, servicios, disponibilidad, administración, reservas transaccionales, pruebas de seguridad, mejoras visuales y despliegue.

Cada cambio integrado se puede consultar en el historial del repositorio.

## 21. Evidencias y sustentación

Para la entrega de la Fase I se deben conservar y presentar por separado:

- Prototipo inicial HTML/CSS/JavaScript.
- Documento de diseño y bocetos.
- Capturas de los flujos de cliente y administrador.
- Evidencia de autenticación y permisos.
- Evidencia de persistencia y rechazo de horarios ocupados.
- Registro de revisión de usabilidad y mejoras.
- Datos ficticios para demostración.
- Identificador de la versión entregada.
- Declaración verificable de herramientas de IA utilizadas y aportes individuales.

Las capturas complementan la demostración, pero no sustituyen las pruebas funcionales del sistema.

## 22. Identificación de la entrega

- **Proyecto:** Cecilia Zambrano — Sistema de Reservas.
- **Asignatura:** Programación de Plataformas Web.
- **Fase:** I — Aplicación web Angular y Firebase.
- **Integrantes:** Erick Yunga y Brandon Rivera.
- **Repositorio:** https://github.com/BrandonFRZ-cki/CecilaZambrano_Reservas
- **Rama:** `main`.
- **Aplicación:** https://cecila-zambrano-reservas.vercel.app/
- **Versión evaluable:** pendiente de fijar mediante etiqueta o SHA definitivo de entrega.

---

**Cecilia Zambrano — Sistema de Reservas**

Proyecto académico para la gestión digital de citas, clientes, servicios y disponibilidad.