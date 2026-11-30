import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// iPhone: al cerrar el teclado, la pantalla vuelve a su sitio (no se queda desplazada)
window.addEventListener('focusout', () => { setTimeout(() => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0) }, 50) })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
