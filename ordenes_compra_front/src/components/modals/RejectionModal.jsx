// src/components/modals/RejectionModal.jsx

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiAlertTriangle, FiSend } from 'react-icons/fi';
import LoadingButton from '../common/LoadingButton';

const RejectionModal = ({ isOpen, onClose, onConfirm, isLoading }) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    if (reason.trim()) {
      onConfirm(reason);
      setReason(''); // Limpiar el campo después de confirmar
    }
  };

  const handleClose = () => {
    setReason(''); // Limpiar el campo al cerrar
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={handleClose}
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
            className="bg-surface-light dark:bg-surface-dark rounded-2xl shadow-2xl w-full max-w-lg border border-border-light dark:border-border-dark overflow-hidden"
          >
            <header className="flex justify-between items-center p-6 border-b border-border-light dark:border-border-dark">
              <div className="flex items-center gap-3">
                <FiAlertTriangle className="text-danger" size={24}/>
                <h2 className="text-2xl font-bold text-text-light dark:text-text-dark">Rechazar Orden</h2>
              </div>
              <button 
                onClick={handleClose}
                disabled={isLoading}
                className="p-2 text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiX size={20}/>
              </button>
            </header>

            <div className="p-6">
              <label htmlFor="rejection-reason" className="font-semibold text-text-light dark:text-text-dark mb-2 block">
                Motivo del Rechazo (Obligatorio)
              </label>
              <textarea
                id="rejection-reason"
                rows="4"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe por qué se está rechazando esta orden..."
                className="w-full p-3 bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-lg text-text-light dark:text-text-dark focus:ring-2 focus:ring-danger/50 focus:outline-none resize-none"
                disabled={isLoading}
              ></textarea>
              {!reason.trim() && (
                <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                  Por favor, proporciona un motivo para rechazar la orden.
                </p>
              )}
            </div>

            <footer className="p-6 bg-background-light dark:bg-slate-900/50 border-t border-border-light dark:border-border-dark flex justify-end gap-4">
              <button 
                type="button" 
                onClick={handleClose}
                disabled={isLoading}
                className="px-6 py-2.5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancelar
              </button>
              <LoadingButton 
                onClick={handleConfirm} 
                isLoading={isLoading}
                disabled={!reason.trim()} // El botón se deshabilita si no hay motivo
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white rounded-lg transition bg-danger hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiSend/> Confirmar Rechazo
              </LoadingButton>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default RejectionModal;

