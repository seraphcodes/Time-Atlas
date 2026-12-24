import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import BabylonApp from './babylon/BabylonApp.jsx'
import './styles/global.css'
import './rome/rome.css'
import './babylon/babylon.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BabylonApp />
  </StrictMode>,
)
