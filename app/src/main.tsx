import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('#root introuvable');

// Ключ старого переключателя языка, код его больше не использует.
try {
  localStorage.removeItem('ltk:lang');
} catch {
  // приватный режим или отключённое хранилище — не мешаем запуску
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
