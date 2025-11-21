// src/context/NotificationContext.jsx

import React from 'react';

import toast from 'react-hot-toast';

import ToastNotification from '../components/notifications/ToastNotification'; // Importamos nuestro componente

const NotificationContext = React.createContext({});

export const NotificationProvider = ({ children }) => {

  // La función ahora acepta un objeto con título y mensaje

  const addToast = (content, type = 'success') => {

    toast.custom(

      (t) => (

        <ToastNotification

          t={t}

          type={type}

          title={content.title}

          message={content.message}

        />

      ),

      {

        duration: 4000, // Duración de la notificación

      }

    );

  };

  return (

    <NotificationContext.Provider value={{ addToast }}>

      {children}

    </NotificationContext.Provider>

  );

};

export const useNotifier = () => {
  const context = React.useContext(NotificationContext);
  // Asegurar que siempre devolvamos un objeto con addToast
  if (!context || !context.addToast) {
    // Si el contexto no está disponible, devolver una función no-op
    return {
      addToast: (content, type = 'success') => {
        console.warn('NotificationContext no está disponible. Contenido:', content, 'Tipo:', type);
      }
    };
  }
  return context;
};

