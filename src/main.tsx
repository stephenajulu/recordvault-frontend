import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyRuntimeBranding } from './config/runtime';
import { App } from './App';
import './styles/tokens.css';

applyRuntimeBranding();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
