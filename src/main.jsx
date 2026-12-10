import '@fontsource/gantari/400.css';
import '@fontsource/gantari/600.css';
import '@fontsource/gantari/700.css';
import './estilos/base.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
