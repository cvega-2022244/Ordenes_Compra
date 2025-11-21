// src/components/layout/MobileHeader.jsx

import React from 'react';
import { FiMenu } from 'react-icons/fi';

const MobileHeader = ({ onMenuClick }) => {
  return (
    <header className="lg:hidden sticky top-0 bg-surface-light/80 dark:bg-surface-dark/80 backdrop-blur-lg border-b border-border-light dark:border-border-dark p-4 z-20 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <img src="/icono.png" alt="Logo" className="w-8 h-8"/>
        <span className="font-bold text-lg">OrdenesApp</span>
      </div>
      <button onClick={onMenuClick} className="p-2">
        <FiMenu size={24} />
      </button>
    </header>
  );
};

export default MobileHeader;

