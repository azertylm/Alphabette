import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(() => navigator.serviceWorker.ready).then((r) => {
      const eco = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;
      if (!eco) setTimeout(() => r.active?.postMessage('tout-garder'), 3000);
    }).catch(() => {});
  });
}
