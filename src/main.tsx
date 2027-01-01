import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Rescue } from './components/Rescue';
import { startColours } from './lib/colours';
import { peek } from './lib/session';
import { startSound } from './lib/sound';
import { startSync } from './lib/sync';
import './styles/app.css';

startColours();
startSound();
peek();
void startSync();

createRoot(document.getElementById('root')!).render(<StrictMode><Rescue><App /></Rescue></StrictMode>);
