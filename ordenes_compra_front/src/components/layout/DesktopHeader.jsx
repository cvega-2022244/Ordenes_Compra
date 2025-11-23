// src/components/layout/DesktopHeader.jsx

import React from 'react';
import { useHeader } from '../../context/HeaderContext';

const DesktopHeader = () => {
  const { headerContent } = useHeader();

  return (
    // Oculto en móvil, visible en escritorio. Altura y borde coinciden con la Sidebar.
    <header className="hidden lg:flex items-center justify-between h-20 px-8 border-b border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark">
      {headerContent}
    </header>
  );
};

export default DesktopHeader;

