import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { initializeFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getFunctions } from 'firebase/functions';

/**
 * Konfigurasi Firebase untuk web.
 *
 * Nilai diambil dari environment variables yang di-inject saat build (lihat
 * webpack.config.js dan file `.env.example`). Ini menghindari hardcoding di
 * source, tetapi nilai tetap terlihat di bundle browser dan bukan merupakan
 * cara menyembunyikan API key dari pengguna.
 *
 * Catatan keamanan: `apiKey` Firebase Web SDK bersifat identitas project,
 * bukan otorisasi. Akses data tetap dikendalikan oleh Firebase Security Rules
 * dan API Restrictions di Google Cloud Console.
 */
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.FIREBASE_API_KEY ?? '',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN ?? 'smart-water-tank-e49d6.firebaseapp.com',
  databaseURL:
    process.env.FIREBASE_DATABASE_URL ??
    'https://smart-water-tank-e49d6-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: process.env.FIREBASE_PROJECT_ID ?? 'smart-water-tank-e49d6',
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID ?? '1093326028578',
  appId: process.env.FIREBASE_APP_ID ?? '1:1093326028578:web:3e14241e31690859662f7b',
};

if (!firebaseConfig.apiKey) {
  throw new Error(
    'FIREBASE_API_KEY belum di-set. Salin .env.example menjadi .env lalu isi nilainya sebelum build web.',
  );
}

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const database = getDatabase(firebaseApp);
export const firestore = initializeFirestore(firebaseApp, {
  experimentalAutoDetectLongPolling: true,
});
export const auth = getAuth(firebaseApp);
export const functions = getFunctions(firebaseApp, 'asia-southeast1');
export const WEB_PUSH_VAPID_KEY = process.env.FIREBASE_VAPID_KEY ?? '';

export default database;
