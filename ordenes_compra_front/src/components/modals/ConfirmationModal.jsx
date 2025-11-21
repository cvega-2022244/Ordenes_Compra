// src/components/modals/ConfirmationModal.jsx
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LoadingButton from '../common/LoadingButton';
import { FiAlertTriangle, FiCheckCircle } from 'react-icons/fi';

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, children, type = 'danger', isLoading = false }) => {
  if (!isOpen) return null;

  const config = {
    danger: {
      icon: <FiAlertTriangle className="text-danger" size={24} />,
      iconBg: 'bg-danger/10',
      buttonBg: 'bg-danger hover:bg-red-600',
      buttonText: 'Sí, Eliminar'
    },
    success: {
      icon: <FiCheckCircle className="text-success" size={24} />,
      iconBg: 'bg-success/10',
      buttonBg: 'bg-success hover:bg-emerald-600',
      buttonText: 'Sí, Aprobar'
    }
  };

  const currentConfig = config[type];

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-surface-light dark:bg-surface-dark rounded-2xl shadow-2xl w-full max-w-md border border-border-light dark:border-border-dark overflow-hidden"
        >
          {/* --- CUERPO DEL MODAL --- */}
          <div className="p-8 text-center">
            {/* Icono de Alerta */}
            <div className={`w-12 h-12 mx-auto mb-5 rounded-full ${currentConfig.iconBg} flex items-center justify-center`}>
              {currentConfig.icon}
            </div>
            
            {/* Título */}
            <h3 className="text-xl font-bold text-text-light dark:text-text-dark mb-2">{title}</h3>
            
            {/* Mensaje de descripción */}
            <div className="text-sm text-text-muted-light dark:text-text-muted-dark">
              {children}
            </div>
          </div>
          {/* --- PIE DE PÁGINA CON BOTONES --- */}
          <div className="flex items-center gap-4 p-4 bg-background-light dark:bg-background-dark border-t border-border-light dark:border-border-dark">
            <button 
              onClick={onClose} 
              disabled={isLoading}
              className="w-full px-4 py-2.5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
            <LoadingButton
              isLoading={isLoading}
              onClick={onConfirm}
              className={`w-full px-4 py-2.5 text-sm font-medium text-white rounded-lg transition ${currentConfig.buttonBg}`}
            >
              {currentConfig.buttonText}
            </LoadingButton>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ConfirmationModal;
