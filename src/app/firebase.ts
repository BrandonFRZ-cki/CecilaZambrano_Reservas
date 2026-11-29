
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

import { environment } from '../environments/environment';

// Inicializar Firebase con la configuración del proyecto.
export const firebaseApp = initializeApp(
  environment.firebaseConfig
);

// Obtener la instancia de Cloud Firestore.
export const db = getFirestore(firebaseApp);

// Obtener la instancia de Firebase Authentication.
export const auth = getAuth(firebaseApp);
