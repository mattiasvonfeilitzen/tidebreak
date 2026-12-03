/**
 * Entry point: global styles, WebGL check, service-worker registration and
 * App start. `window.__tb` exposes the app for debugging and the e2e test.
 */
import './ui/styles.css';
import { App } from './app/App';
import { hasWebGL } from './render/Renderer';
import { t } from './i18n';

declare global {
  interface Window {
    __tb?: App;
  }
}

function boot(): void {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const ui = document.getElementById('ui') as HTMLElement;
  if (!hasWebGL()) {
    const b = document.getElementById('boot')!;
    b.textContent = t('errors.webgl');
    return;
  }
  const app = new App(canvas, ui);
  window.__tb = app;
  app.start();

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
        /* offline support unavailable – game still works */
      });
    });
  }
}

boot();
