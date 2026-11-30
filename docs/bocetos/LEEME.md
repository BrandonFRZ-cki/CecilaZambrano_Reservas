# Bocetos de Fase I

Bocetos (wireframes) de las pantallas principales que pide la actividad 2 del documento de Fase I.

- `bocetos-fase1.ai`: archivo de Illustrator con **7 mesas de trabajo**. Cada pantalla está en su propia capa y todo se puede editar.
- `generar-bocetos.jsx`: script que vuelve a crear el `.ai` desde cero. Se usa desde Illustrator con *Archivo > Secuencias de comandos > Otra secuencia de comandos…*. Si lo ejecutas, reemplaza el `.ai`.

| Mesa | Pantalla | Ruta |
|---|---|---|
| 01 | Catálogo de servicios | `/` |
| 02 | Detalle del servicio y modalidad | `/agendar` (pasos 1 y 2) |
| 03 | Disponibilidad: día y hora | `/agendar` (pasos 3 y 4) |
| 04 | Reserva y confirmación | `/agendar`, `/agendar-invitado` |
| 05 | Mis reservas | `/mis-reservas` |
| 06 | Acceso | `/login`, `/registro` |
| 07 | Administración | `/admin` |

Cada mesa trae la versión de escritorio (1280 px), la versión móvil (390 px) y notas numeradas que explican las decisiones de diseño y usabilidad.

## Exportar como imagen

*Archivo > Exportar > Exportar para pantallas…*, elegir **Mesas de trabajo: Todo**, formato PNG y guardar en `docs/bocetos/png/`.
