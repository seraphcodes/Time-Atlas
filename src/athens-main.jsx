import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AthensApp from './athens/AthensApp.jsx'
import './styles/global.css'
import './rome/rome.css'
import './athens/athens.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AthensApp />
  </StrictMode>,
)
