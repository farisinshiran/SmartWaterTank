/**
 * Service Worker untuk notifikasi push.
 *
 * Konfigurasi Firebase tidak lagi ditulis langsung di file ini. Nilai diambil
 * dari `/firebase-config.js` yang di-generate saat build dari environment
 * variables, sehingga tidak ada API key yang hardcoded di repository.
 */
importScripts('https://www.gstatic.com/firebasejs/13.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.0.0/firebase-messaging-compat.js');
importScripts('/firebase-config.js');

if (typeof self.__FIREBASE_CONFIG__ === 'undefined') {
  throw new Error('Konfigurasi Firebase belum dimuat. Pastikan FIREBASE_API_KEY diset saat build.');
}

firebase.initializeApp(self.__FIREBASE_CONFIG__);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  const title = notification.title || 'Notifikasi Smart Water Tank';
  const options = {
    body: notification.body || 'Ada pembaruan alarm toren.',
    tag: payload.data?.notificationId,
    data: { url: payload.fcmOptions?.link || '/' },
  };

  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(self.clients.openWindow(url));
});
