import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Only register service worker in production builds.
// In dev mode, unregister any existing service workers and clear cache to prevent stale chunk conflicts.
if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister();
      }
    });
    if ('caches' in window) {
      caches.keys().then((keys) => {
        for (const key of keys) {
          caches.delete(key);
        }
      });
    }
  } else {
    try {
      registerSW({
        immediate: true,
        onRegisterError() {
          // Ignore service worker registration errors in restricted or older WebViews
        },
      });
    } catch {
      // App continues working normally using local storage
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
