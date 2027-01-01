/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkOnly } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>;
};

self.skipWaiting();
clientsClaim();

// Precache app shell ONLY (never Google Drive data)
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Strictly bypass cache for Google Drive APIs, Auth, and backend Push routes
registerRoute(/^https:\/\/www\.googleapis\.com\/.*/i, new NetworkOnly());
registerRoute(/^https:\/\/identitytoolkit\.googleapis\.com\/.*/i, new NetworkOnly());
registerRoute(/^https:\/\/securetoken\.googleapis\.com\/.*/i, new NetworkOnly());
registerRoute(/^\/api\/.*/i, new NetworkOnly());

// Cache Google Fonts for crisp typography offline
registerRoute(
  /^https:\/\/fonts\.googleapis\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

registerRoute(
  /^https:\/\/fonts\.gstatic\.com\/.*/i,
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

interface PushPayloadData {
  title?: string;
  body?: string;
  tag?: string;
  language?: 'en' | 'bn';
  sound?: string;
  vibration?: boolean;
  dateStr?: string;
  totalSaved?: number;
  remainingTarget?: number;
  url?: string;
}

self.addEventListener('push', (event: PushEvent) => {
  let payload: PushPayloadData = {};
  if (event.data) {
    try {
      payload = event.data.json() as PushPayloadData;
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const language = payload.language === 'bn' ? 'bn' : 'en';
  const title =
    payload.title ||
    (language === 'bn' ? '💰 আজকের সঞ্চয়ের সময় হয়েছে!' : "💰 It's time to save!");
  const body =
    payload.body ||
    (language === 'bn'
      ? 'আজ আপনার হাতে যত টাকা আছে, সেখান থেকে কিছু টাকা সঞ্চয় করুন।'
      : 'Save any amount you can afford today and get closer to your savings goal.');

  const actions =
    language === 'bn'
      ? [
          { action: 'save-now', title: 'এখনই জমা করুন' },
          { action: 'snooze-10', title: '১০ মি. পরে' },
          { action: 'snooze-30', title: '৩০ মি. পরে' },
          { action: 'snooze-60', title: '১ ঘণ্টা পরে' },
          { action: 'skip-today', title: 'আজ বাদ দিন' },
        ]
      : [
          { action: 'save-now', title: 'Save Now' },
          { action: 'snooze-10', title: 'Snooze 10m' },
          { action: 'snooze-30', title: 'Snooze 30m' },
          { action: 'snooze-60', title: 'In 1 Hour' },
          { action: 'skip-today', title: 'Skip Today' },
        ];

  const options: NotificationOptions & {
    vibrate?: number[];
    actions?: Array<{ action: string; title: string }>;
    renotify?: boolean;
  } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || `daily-savings-reminder-${payload.dateStr || 'today'}`,
    renotify: true,
    requireInteraction: true,
    ...(payload.vibration !== false ? { vibrate: [220, 100, 220, 100, 320] } : {}),
    actions,
    data: {
      url: payload.url || '/?action=quick-save',
      language,
      sound: payload.sound || 'chime',
      vibration: payload.vibration !== false,
      dateStr: payload.dateStr,
      totalSaved: payload.totalSaved,
      remainingTarget: payload.remainingTarget,
    },
  };

  // Notify any open app tabs to play audible alarm sound immediately
  const notifyClients = self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clientList) => {
      for (const client of clientList) {
        client.postMessage({
          type: 'ALARM_FIRED',
          payload: {
            title,
            body,
            sound: payload.sound || 'chime',
            vibration: payload.vibration !== false,
            dateStr: payload.dateStr,
          },
        });
      }
    });

  event.waitUntil(Promise.all([self.registration.showNotification(title, options), notifyClients]));
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  const action = event.action || 'save-now';
  const notifData = (event.notification.data || {}) as Record<string, unknown>;
  event.notification.close();

  const targetUrl =
    action === 'save-now'
      ? '/?action=quick-save'
      : `/?reminderAction=${encodeURIComponent(action)}`;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            await client.focus();
          }
          client.postMessage({
            type: 'REMINDER_ACTION',
            action,
            payload: notifData,
          });
          return;
        }
        if (self.clients.openWindow) {
          await self.clients.openWindow(targetUrl);
        }
      })
  );
});
