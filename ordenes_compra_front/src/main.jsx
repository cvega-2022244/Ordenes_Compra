// src/main.jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import { HeaderProvider } from './context/HeaderContext.jsx'
import { Toaster } from 'react-hot-toast'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <NotificationProvider>
          <AuthProvider>
            <HeaderProvider>
              {/* --- AJUSTE AQUÍ --- */}
              {/* El contenedor ahora será transparente, nuestro componente ya tiene estilo */}
              <Toaster position="top-right" toastOptions={{
                className: '',
                style: {
                  background: 'transparent',
                  padding: '0',
                  boxShadow: 'none',
                },
              }}/>
              <App />
            </HeaderProvider>
          </AuthProvider>
        </NotificationProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
