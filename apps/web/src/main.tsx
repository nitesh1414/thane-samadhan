import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installGoogleTranslateDomGuard } from './lib/googleTranslate';
import './index.css';
import App from './App';

installGoogleTranslateDomGuard();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
