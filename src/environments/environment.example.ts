// Configuración de ejemplo.
// Copia este archivo como environment.ts (en esta misma carpeta) y reemplaza los valores
// con los de Firebase Console → Configuración del proyecto → Tus apps → App web.
// environment.ts está en .gitignore y no se sube al repositorio.
export const environment = {
  production: false,
  firebaseConfig: {
    apiKey: 'TU_API_KEY',
    authDomain: 'TU_PROYECTO.firebaseapp.com',
    projectId: 'TU_PROYECTO',
    storageBucket: 'TU_PROYECTO.firebasestorage.app',
    messagingSenderId: 'TU_SENDER_ID',
    appId: 'TU_APP_ID'
  }
};
