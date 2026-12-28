import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { vibrar } from './vibrar'

// iPhone: al cerrar el teclado, la pantalla vuelve a su sitio (no se queda desplazada)
window.addEventListener('focusout', () => { setTimeout(() => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0) }, 50) })

// Vibración suave al pulsar los botones principales, las pestañas y los filtros (solo iPhone)
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest?.('button:not(:disabled)')
  if (!b) return
  if (b.matches('.chip, .tab-bar button, .seg button')) vibrar('seleccion')
  else if (b.matches('.btn-primary, .btn-match, .btn-peligro, .btn-elegir, .btn-seguir')) vibrar('ligero')
}, { passive: true })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
