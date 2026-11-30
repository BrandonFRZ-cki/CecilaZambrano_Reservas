# Evidencias funcionales — Fase I

## Cecilia Zambrano — Sistema de Reservas

**Asignatura:** Programación de Plataformas Web  
**Universidad:** Universidad Politécnica Salesiana  
**Tecnologías:** Angular, TypeScript, Firebase Authentication y Cloud Firestore  
**Fase:** I — Aplicación web con Angular y Firebase

### 1. Objetivo

Documentar mediante capturas de pantalla las principales funcionalidades del sistema Cecilia Zambrano, incluyendo la navegación, autenticación, gestión de reservas, administración, seguridad y persistencia de datos.

Las evidencias corresponden a la aplicación desarrollada en Angular y publicada en Vercel.

**Aplicación:** https://cecila-zambrano-reservas.vercel.app/

**Repositorio:** https://github.com/BrandonFRZ-cki/CecilaZambrano_Reservas

## 2. Evidencias de la aplicación

### Evidencia 01 — Página principal

![Página principal](01-inicio.png)

**Descripción:** Presentación de la aplicación, identidad visual del negocio, información de los servicios y opciones de navegación.

### Evidencia 02 — Registro de usuario

![Registro](02-registro.png)

**Descripción:** Formulario de creación de cuentas de clientes, con campos para ingresar información personal y credenciales.

### Evidencia 03 — Inicio de sesión

![Inicio de sesión](03-login.png)

**Descripción:** Pantalla de autenticación mediante credenciales y opción de acceso con Google.

### Evidencia 04 — Panel del cliente

![Panel del cliente](04-panel-cliente.png)

**Descripción:** Interfaz del usuario autenticado, con acceso a las funciones de reserva y consulta de citas.

### Evidencia 05 — Disponibilidad

![Disponibilidad](05-disponibilidad.png)

**Descripción:** Selección de servicio, modalidad, fecha y horario mediante el calendario de reservas.

### Evidencia 06 — Reserva confirmada

![Reserva confirmada](06-reserva-confirmada.png)

**Descripción:** Resultado de registrar una cita ficticia con fecha, horario y servicio seleccionados.

### Evidencia 07 — Mis reservas

![Mis reservas](07-mis-reservas.png)

**Descripción:** Pantalla que permite al cliente consultar sus citas registradas y sus respectivos estados.

### Evidencia 08 — Panel administrativo

![Panel administrativo](08-panel-admin.png)

**Descripción:** Tablero del administrador con indicadores, próximas citas y accesos a los módulos de gestión.

### Evidencia 09 — Gestión de clientes

![Gestión de clientes](09-gestion-clientes.png)

**Descripción:** Interfaz administrativa para consultar, buscar y registrar fichas de clientes.

### Evidencia 10 — Gestión de servicios

![Gestión de servicios](10-gestion-servicios.png)

**Descripción:** Administración del catálogo, incluyendo nombre, descripción, duración, precios y estado de los servicios.

### Evidencia 11 — Gestión de horarios

![Gestión de horarios](11-gestion-horarios.png)

**Descripción:** Configuración de los horarios semanales de atención y bloqueo de fechas o franjas horarias.

### Evidencia 12 — Administración de reservas

![Administración de reservas](12-administrar-reservas.png)

**Descripción:** Consulta administrativa de las citas registradas, con filtros y acciones según su estado.

### Evidencia 13 — Cancelación de reserva

![Cancelación](13-cancelacion.png)

**Descripción:** Evidencia del proceso de cancelación de una cita. Para comprobar la liberación del horario también debe verificarse que vuelva a estar disponible.

### Evidencia 14 — Seguridad y permisos

![Seguridad](14-seguridad.png)

**Descripción:** Prueba de restricción de acceso a funcionalidades administrativas o a reservas pertenecientes a otros usuarios.

### Evidencia 15 — Persistencia de datos

![Persistencia](15-persistencia.png)

**Descripción:** Comprobación de que una reserva continúa almacenada y puede consultarse después de recargar la aplicación o iniciar sesión nuevamente.

### Evidencia 16 — Diseño adaptable

![Diseño adaptable](16-responsive.png)

**Descripción:** Visualización de la interfaz en una pantalla de tamaño móvil, mostrando la adaptación de sus componentes.

## 3. Tecnologías utilizadas

- **Angular:** componentes, navegación y formularios.
- **TypeScript:** lógica y validaciones.
- **Firebase Authentication:** identificación y autenticación de usuarios.
- **Cloud Firestore:** persistencia de clientes, servicios y reservas.
- **Firestore Security Rules:** control de acceso y permisos.
- **Vercel:** despliegue de la aplicación.

## 4. Alcance de las evidencias

Las capturas documentan visualmente las funcionalidades principales de la aplicación.

Las evidencias de seguridad, persistencia y disponibilidad deben interpretarse junto con los procedimientos de prueba realizados.

Una captura de pantalla por sí sola no sustituye la comprobación funcional de permisos o reglas de negocio.

## 5. Conclusión

Este conjunto de evidencias documenta las interfaces y los flujos principales de la Fase I del sistema Cecilia Zambrano.

Las capturas complementan el código fuente, las pruebas automatizadas, la revisión de usabilidad y la demostración funcional de la aplicación.