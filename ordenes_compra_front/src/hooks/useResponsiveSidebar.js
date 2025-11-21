// src/hooks/useResponsiveSidebar.js

import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const useResponsiveSidebar = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);
  const location = useLocation();

  // Cierra la barra lateral en móvil al cambiar de ruta
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  // Maneja el redimensionamiento de la ventana
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return { isSidebarOpen, setSidebarOpen };
};

export default useResponsiveSidebar;

