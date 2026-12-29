import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { peek } from './lib/session';
import { startSound } from './lib/sound';
import { disk } from './lib/store';
import './styles/app.css';

// The fire lights itself on the very first visit only.
if (!disk.get('seen', false) && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  document.body.classList.add('first');
  setTimeout(() => document.body.classList.remove('first'), 2800);
}
disk.set('seen', true);
startSound();
peek();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
