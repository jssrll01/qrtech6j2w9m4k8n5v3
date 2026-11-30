import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { QrProvider } from './lib/QrContext.jsx';
import './styles.css';
import './mobile.css';
import './lib/lock.js';

createRoot(document.getElementById('root')).render(
  <BrowserRouter><QrProvider><App /></QrProvider></BrowserRouter>
);
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
