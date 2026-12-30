import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { peek } from './lib/session';
import { startSound } from './lib/sound';
import './styles/app.css';

startSound();
peek();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
