// src/hooks/useResponsiveSidebar.js

import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const useResponsiveSidebar = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });
  const location = useLocation();
  const previousWidthRef = useRef(typeof window !== 'undefined' ? window.innerWidth : 1024);
  const isUserControlledRef = useRef(false);

  // Cierra la barra lateral en móvil al cambiar de ruta
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
      isUserControlledRef.current = false;
    }
  }, [location.pathname]);

  // Maneja el redimensionamiento de la ventana con debounce y detección de cambios significativos
  useEffect(() => {
    let timeoutId;
    
    const handleResize = () => {
      clearTimeout(timeoutId);
      
      timeoutId = setTimeout(() => {
        const currentWidth = window.innerWidth;
        const previousWidth = previousWidthRef.current;
        const isDesktop = currentWidth >= 1024;
        const wasDesktop = previousWidth >= 1024;
        
        // Solo cambiar el estado si hay un cambio real entre móvil y desktop
        // Ignorar cambios menores (como abrir/cerrar la consola de DevTools)
        if (isDesktop !== wasDesktop) {
          // Si el usuario ha controlado manualmente el sidebar, respetar su elección
          // solo si el cambio es realmente significativo (más de 200px de diferencia)
          const widthDifference = Math.abs(currentWidth - previousWidth);
          
          if (widthDifference > 200 || !isUserControlledRef.current) {
            if (isDesktop) {
              setSidebarOpen(true);
            } else {
              setSidebarOpen(false);
            }
            isUserControlledRef.current = false;
          }
        }
        
        previousWidthRef.current = currentWidth;
      }, 150); // Debounce de 150ms para evitar cambios muy rápidos
    };

    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Wrapper para setSidebarOpen que marca cuando el usuario controla manualmente
  const setSidebarOpenWithControl = (value) => {
    isUserControlledRef.current = true;
    setSidebarOpen(value);
  };

  return { isSidebarOpen, setSidebarOpen: setSidebarOpenWithControl };
};

export default useResponsiveSidebar;

