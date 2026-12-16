import '@fontsource/dm-serif-display/400.css';
import '@fontsource/dm-serif-display/400-italic.css';
import '@fontsource/hind/400.css';
import '@fontsource/hind/500.css';
import '@fontsource/hind/600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import ToastProvider from './context/ToastProvider.jsx';
import './index.css';
import { startInstallWatch } from './lib/installPrompt.js';
import { installKeyRepeatGuard } from './lib/keyRepeatGuard.js';

installKeyRepeatGuard();
// Before anything renders, so the browser's install offer is never missed.
startInstallWatch();
// The service worker (public/sw.js) shows order alerts and lets browsers install ScanServe as an
// app. Registered after the page has loaded, so it never slows the first screen.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
