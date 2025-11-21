// src/components/auth/AuthLayout.jsx
import React from 'react';
import { motion } from 'framer-motion';

const AuthLayout = ({ children, title, subtitle }) => { // Añadimos subtitle
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background-light dark:bg-background-dark">
      {/* Columna Izquierda (Imagen) */}
      <div className="hidden lg:flex flex-col items-center justify-center p-8 relative overflow-hidden bg-primary/5 dark:bg-slate-800"> 
        {/* --- ¡LA CORRECCIÓN CLAVE! --- */}
        {/* Se cambió dark:bg-slate-900 por dark:bg-slate-800 y se añadió un fondo sutil para el modo claro */}
        
        {/* Formas decorativas animadas */}
        <motion.div 
          className="absolute -top-20 -left-20 w-64 h-64 bg-primary/10 rounded-full filter blur-3xl"
          animate={{ x: [0, 20, 0], y: [0, -20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div 
          className="absolute -bottom-20 -right-20 w-72 h-72 bg-primary/5 rounded-full filter blur-3xl"
          animate={{ x: [0, -20, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        
        <motion.img
          src="/icono.png"
          alt="Logo de la App"
          className="w-48 h-48 mb-8 z-10"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
        />
        <motion.h1 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }}
          className="text-5xl font-bold text-primary dark:text-white z-10"
        >
          OrdenesApp
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.6 }}
          className="text-text-muted-light dark:text-slate-400 mt-4 text-center max-w-sm z-10"
        >
          La solución definitiva para la gestión de órdenes de servicio.
        </motion.p>
      </div>

      {/* Columna Derecha (Formulario) */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden text-center mb-10">
              <img src="/icono.png" alt="Logo" className="w-20 mx-auto"/>
          </div>
          <h2 className="text-4xl font-bold text-text-light dark:text-text-dark text-center lg:text-left">{title}</h2>
          <p className="mt-2 text-text-muted-light dark:text-text-muted-dark text-center lg:text-left">{subtitle}</p>
          
          {/* Eliminamos el fondo de tarjeta para un look más integrado */}
          <div className="mt-8">
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthLayout;
