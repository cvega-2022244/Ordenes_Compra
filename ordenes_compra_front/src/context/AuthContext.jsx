// src/context/AuthContext.jsx

import React, { createContext, useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifier } from './NotificationContext'; // ¡Importar nuestro hook de notificaciones!

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = sessionStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (error) {
      return null;
    }
  });

  const navigate = useNavigate();
  const notificationContext = useNotifier(); // Obtener el contexto
  const addToast = notificationContext?.addToast || ((content, type) => {
    // Fallback si addToast no está disponible
    console.warn('addToast no disponible:', content, type);
  });

  const login = async (userData) => {
    try {
      const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: userData.identifier || userData.email || userData.nombre_usuario,
          password: userData.password,
        }),
      });

      // Intentar parsear la respuesta como JSON
      let result;
      try {
        const responseText = await response.text();
        result = responseText ? JSON.parse(responseText) : {};
      } catch (parseError) {
        // Si no es JSON válido, crear un resultado con mensaje de error
        result = { mensaje: 'Error al procesar la respuesta del servidor.' };
      }

      if (!response.ok) {
        // Si la respuesta no es exitosa, lanzamos un error con el mensaje del backend
        throw new Error(result.mensaje || 'Credenciales incorrectas.');
      }
      
      // Si el login es exitoso...
      sessionStorage.setItem('user', JSON.stringify(result.usuario));
      setUser(result.usuario);
      navigate('/');
      addToast({ title: '¡Bienvenido!', message: `Sesión iniciada correctamente.` }, 'success');

    } catch (error) {
      // Capturamos cualquier error y mostramos la notificación
      // No logueamos el error completo para evitar ruido en la consola
      const errorMessage = error.message || 'Ocurrió un error al iniciar sesión';
      
      try {
        addToast({ title: 'Error de Autenticación', message: errorMessage }, 'error');
      } catch (toastError) {
        // Si falla el toast, mostrar un alert como último recurso
        alert(`Error de Autenticación: ${errorMessage}`);
      }
    }
  };

  const logout = () => {
    sessionStorage.removeItem('user');
    setUser(null);
    navigate('/login');
    try {
      addToast({ title: 'Sesión Cerrada', message: 'Has cerrado sesión exitosamente.' }, 'success');
    } catch (error) {
      console.warn('No se pudo mostrar la notificación de cierre de sesión:', error);
    }
  };

  const value = { user, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};
