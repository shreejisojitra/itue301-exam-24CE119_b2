import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';   // global styles
import App from './App';

// Mount the React app onto the <div id="root"> in index.html
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
