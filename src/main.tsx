import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* AuthProvider HOLDS the login state; any component below it
        can read it with useAuth() (src/context/AuthContext.tsx). */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
