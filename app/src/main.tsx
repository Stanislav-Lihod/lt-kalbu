import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/pictures.css';
import './styles/dictionary.css';
import './styles/games.css';
import './styles/trainers.css';
import './styles/book.css';

const root = document.getElementById('root');
if (!root) throw new Error('#root introuvable');

try {
  localStorage.removeItem('ltk:lang');
} catch {
  void 0;
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
