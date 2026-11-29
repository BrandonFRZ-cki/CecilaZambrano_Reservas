// Genera src/environments/environment.ts a partir de variables de entorno.
// Se ejecuta automáticamente antes de "npm run build" (script "prebuild").
//
// - En Vercel: las variables se configuran en Settings → Environment Variables.
// - En local: si las variables no existen y ya tienes environment.ts, se conserva tal cual.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const destino = 'src/environments/environment.ts';

const variables = {
  apiKey: 'FIREBASE_API_KEY',
  authDomain: 'FIREBASE_AUTH_DOMAIN',
  projectId: 'FIREBASE_PROJECT_ID',
  storageBucket: 'FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'FIREBASE_MESSAGING_SENDER_ID',
  appId: 'FIREBASE_APP_ID'
};

const faltantes = Object.values(variables).filter(nombre => !process.env[nombre]);

if (faltantes.length > 0) {
  if (existsSync(destino)) {
    console.log(`[environment] Variables no definidas; se usa el ${destino} local existente.`);
    process.exit(0);
  }

  console.error(`[environment] Faltan variables de entorno: ${faltantes.join(', ')}`);
  console.error('[environment] Configúralas en Vercel o copia environment.example.ts como environment.ts.');
  process.exit(1);
}

const firebaseConfig = Object.fromEntries(
  Object.entries(variables).map(([campo, nombre]) => [campo, process.env[nombre]])
);

const contenido = `// Archivo generado por scripts/generar-environment.mjs. No editar.
export const environment = {
  production: true,
  firebaseConfig: ${JSON.stringify(firebaseConfig, null, 2).replace(/\n/g, '\n  ')}
};
`;

mkdirSync('src/environments', { recursive: true });
writeFileSync(destino, contenido);
console.log(`[environment] ${destino} generado desde variables de entorno.`);
