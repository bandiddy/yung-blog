import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Initialize in-memory storage (or use localStorage if available)
if (!window.storage) {
  const memoryStore = {};
  window.storage = {
    get: async (key) => ({ value: memoryStore[key] || null }),
    set: async (key, value) => { memoryStore[key] = value; }
  };
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
