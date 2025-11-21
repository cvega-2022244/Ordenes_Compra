// src/hooks/useClickOutside.js

import { useEffect } from 'react';

export const useClickOutside = (ref, handler) => {
  useEffect(() => {
    const listener = (event) => {
      // No hacer nada si el clic es dentro del elemento referenciado o sus descendientes
      if (!ref.current || ref.current.contains(event.target)) {
        return;
      }
      
      // --- ¡CORRECCIÓN PARA CLICS EN EL PORTAL! ---
      // Verificar si el clic está dentro del portal (dropdown)
      const portalRoot = document.getElementById('portal-root');
      if (portalRoot && portalRoot.contains(event.target)) {
        return; // No cerrar si el clic es dentro del portal (dropdown)
      }
      
      // --- ¡CORRECCIÓN PARA SCROLL! ---
      // Si es un evento de scroll, verificar si está ocurriendo dentro del portal
      if (event.type === 'scroll') {
        // Verificar si el scroll está ocurriendo dentro del portal
        if (portalRoot && portalRoot.contains(event.target)) {
          return; // No cerrar si el scroll es dentro del portal (dropdown)
        }
        // Si el target es un elemento específico (no window/document), probablemente es scroll interno
        // Solo cerrar si el scroll es en window, document, documentElement o body (página principal)
        const isMainScroll = event.target === window || 
                             event.target === document || 
                             event.target === document.documentElement || 
                             event.target === document.body;
        if (isMainScroll) {
          handler(event);
        }
        // Si no es scroll principal, no hacer nada (es scroll dentro de un contenedor)
        return;
      }
      
      // --- ¡LA CORRECCIÓN CLAVE PARA CLICS! ---
      // No hacer nada si el clic es en una barra de desplazamiento del navegador.
      // Si el clientX está fuera del viewport, es probable que sea una scrollbar.
      if (event.clientX >= document.documentElement.clientWidth) {
          return;
      }
      handler(event);
    };
    
    // El listener de scroll se mantiene para cerrar el menú si se desplaza la página principal
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    document.addEventListener('scroll', listener, true); 
    
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
      document.removeEventListener('scroll', listener, true);
    };
  }, [ref, handler]);
};
