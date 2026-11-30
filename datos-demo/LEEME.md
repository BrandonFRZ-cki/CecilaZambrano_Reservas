# Datos de demostración

Carga datos **ficticios** para presentar la app: 14 clientes sin cuenta (nombres y teléfonos
inventados) y reservas de lunes a sábado desde el 2 de noviembre hasta el 5 de diciembre de 2026
(atendidas, canceladas y próximas confirmadas). Todo se marca con `demo: true`.

## 1. Obtener la clave (una sola vez)
Firebase Console → ⚙️ Configuración del proyecto → **Cuentas de servicio** →
**Generar nueva clave privada**. Guarda el archivo **fuera del repositorio**
(por ejemplo en `~/Downloads`). Es secreta: nunca la subas a Git.

## 2. Cargar
```bash
cd datos-demo
npm install
GOOGLE_APPLICATION_CREDENTIALS=~/Downloads/NOMBRE-DE-LA-CLAVE.json npm run cargar
```

## 3. Borrar (después de la presentación)
```bash
GOOGLE_APPLICATION_CREDENTIALS=~/Downloads/NOMBRE-DE-LA-CLAVE.json npm run borrar
```
Solo borra documentos con `demo: true`; los datos reales no se tocan.
