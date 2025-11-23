// src/components/common/LoadingButton.jsx

import React from 'react';
import { motion } from 'framer-motion';
import { FiLoader } from 'react-icons/fi';

const LoadingButton = ({ isLoading, onClick, children, className, disabled = false, type = 'button' }) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isLoading || disabled}
      className={`relative flex items-center justify-center transition-colors duration-200 ${className} disabled:opacity-70 disabled:cursor-not-allowed`}
    >
      {/* Indicador de Carga */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <FiLoader className="animate-spin" />
        </motion.div>
      )}
      {/* Contenido del Botón (se oculta cuando está cargando) */}
      <motion.span
        initial={{ opacity: 1 }}
        animate={{ opacity: isLoading ? 0 : 1 }}
      >
        {children}
      </motion.span>
    </button>
  );
};

export default LoadingButton;

