// src/components/dashboard/ActionItems.jsx

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiEdit, FiCheck, FiX, FiInfo, FiEye } from 'react-icons/fi';
import { useNotifier } from '../../context/NotificationContext';
import ConfirmationModal from '../modals/ConfirmationModal';

const ActionItems = () => {
  const [items, setItems] = useState([]); // Iniciar vacío, sin datos de ejemplo
  const [modalState, setModalState] = useState({ isOpen: false, item: null, action: null });
  const [isSubmitting, setIsSubmitting] = useState(false); // Estado de carga
  const { addToast } = useNotifier();

  const openConfirmation = (item, action) => {
    setModalState({ isOpen: true, item, action });
  };

  const handleConfirmAction = async () => {
    const { item, action } = modalState;
    if (!item || !action) return;

    setIsSubmitting(true); // Iniciar la carga

    try {
      if (action === 'approve') {
        // Llamar al endpoint de aprobación que envía a SAP
        const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/aprobar_orden_sap.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ orderId: item.id }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || result.mensaje || 'Fallo al aprobar en el servidor.');
        }

        addToast({ 
          title: '¡Éxito!', 
          message: result.mensaje || `Orden ${item.id} aprobada y enviada a SAP.` 
        }, 'success');
      } else {
        // Llamar al endpoint de rechazo
        const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/rechazar_orden.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ orderId: item.id }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || result.mensaje || 'Fallo al rechazar en el servidor.');
        }

        addToast({ 
          title: 'Orden Rechazada', 
          message: result.mensaje || `La orden ${item.id} ha sido rechazada.` 
        }, 'success');
      }

      // Actualizar la UI localmente
      setItems(currentItems => currentItems.filter(i => i.id !== item.id));

      // Cierra el modal
      setModalState({ isOpen: false, item: null, action: null });

    } catch (error) {
      addToast({ 
        title: 'Error', 
        message: error.message || 'Error al procesar la orden.' 
      }, 'error');
    } finally {
      setIsSubmitting(false); // Finalizar la carga (incluso si hay error)
    }
  };

  return (
    <>
      <ConfirmationModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        onConfirm={handleConfirmAction}
        title={modalState.action === 'approve' ? 'Confirmar Aprobación' : 'Confirmar Rechazo'}
        type={modalState.action === 'approve' ? 'success' : 'danger'}
        isLoading={isSubmitting}
      >
        <p>¿Estás seguro de que quieres {modalState.action === 'approve' ? 'aprobar' : 'rechazar'} la orden <strong className="text-slate-700 dark:text-white">{modalState.item?.id}</strong>?</p>
      </ConfirmationModal>

      <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-2xl shadow-xl border border-border-light dark:border-border-dark h-full">
        <h3 className="font-semibold text-text-light dark:text-text-dark mb-4 flex items-center gap-3">
          <FiEdit className="text-primary"/> Acciones Requeridas
        </h3>
        <div className="space-y-4">
          <AnimatePresence>
            {items.length > 0 ? (
              items.map(item => (
                <motion.div
                  layout 
                  key={item.id} 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 50, transition: { duration: 0.3 } }}
                  className="flex justify-between items-center p-4 rounded-xl bg-background-light dark:bg-slate-900/50"
                >
                  <div>
                    <p className="font-semibold text-primary">{item.id}</p>
                    <p className="text-sm text-text-muted-light dark:text-text-muted-dark">{item.task}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="p-2 rounded-md text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-600"><FiEye/></button>
                    <button onClick={() => openConfirmation(item, 'approve')} className="p-2 rounded-md text-success hover:bg-success/10"><FiCheck/></button>
                    <button onClick={() => openConfirmation(item, 'reject')} className="p-2 rounded-md text-danger hover:bg-danger/10"><FiX/></button>
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col items-center justify-center py-8 px-4"
              >
                <div className="relative mb-4">
                  <div className="absolute inset-0 bg-success/10 rounded-full blur-xl"></div>
                  <div className="relative bg-gradient-to-br from-success/20 to-success/5 p-4 rounded-full border border-success/20">
                    <FiCheck className="text-3xl text-success/70" />
                  </div>
                </div>
                <h4 className="font-semibold text-text-light dark:text-text-dark mb-1">
                  ¡Todo al día!
                </h4>
                <p className="text-sm text-text-muted-light dark:text-text-muted-dark text-center">
                  No hay acciones pendientes en este momento.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
};

export default ActionItems;
