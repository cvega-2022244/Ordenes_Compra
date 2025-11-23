// src/pages/Aprobaciones.jsx

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNotifier } from '../context/NotificationContext';
import { useHeader } from '../context/HeaderContext';
import { useAuth } from '../context/AuthContext';
import ConfirmationModal from '../components/modals/ConfirmationModal';
import RejectionModal from '../components/modals/RejectionModal'; // ¡Importar!
import OrderDetailsModal from '../components/modals/OrderDetailsModal';
import Pagination from '../components/common/Pagination';
import { FiCheck, FiX, FiEye, FiSearch } from 'react-icons/fi';

const StatusPill = ({ status }) => {
  const statusStyles = {
    Aprobado: 'bg-success/10 text-success',
    Pendiente: 'bg-warning/10 text-warning',
    Rechazado: 'bg-danger/10 text-danger',
  };

  return <span className={`px-3 py-1 text-xs font-bold rounded-full ${statusStyles[status]}`}>{status}</span>;
};

const Aprobaciones = ({ approvals, onAction }) => {
  const [approvalModal, setApprovalModal] = useState({ isOpen: false, item: null });
  const [rejectionModal, setRejectionModal] = useState({ isOpen: false, item: null });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');
  const { addToast } = useNotifier();
  const { setHeaderContent } = useHeader();
  const { user } = useAuth();
  
  // Estados para el modal de detalles
  const [isDetailsOpen, setDetailsOpen] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  
  // Estado de carga para aprobación/rechazo
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setHeaderContent(null);
    return () => setHeaderContent(null);
  }, [setHeaderContent]);

  const filteredApprovals = approvals.filter(item => {
    const idStr = (item.id || '').toString().toLowerCase();
    const solicitanteStr = (item.solicitante || '').toString().toLowerCase();
    const searchLower = searchTerm.toLowerCase();
    return idStr.includes(searchLower) || solicitanteStr.includes(searchLower);
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentApprovals = filteredApprovals.slice(indexOfFirstItem, indexOfLastItem);

  // --- ¡NUEVA FUNCIÓN! ---
  const handleItemsPerPageChange = (number) => {
    setItemsPerPage(number);
    setCurrentPage(1); // Resetear a la primera página para evitar errores
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleView = async (orderId) => {
    console.log("🔍 handleView llamado con:", orderId, typeof orderId);
    
    // Abrir el modal inmediatamente
    setDetailsOpen(true);
    setIsLoadingDetails(true);
    setSelectedOrderDetails(null);
    
    try {
      // Extraer el ID numérico si viene en formato OC-001
      let id = orderId;
      if (typeof id === 'string') {
        // Si es "OC-001", extraer "001" y convertir a número
        if (id.startsWith('OC-')) {
          id = parseInt(id.replace('OC-', ''), 10);
        } else {
          // Si es solo un número como string, convertir a número
          id = parseInt(id, 10);
        }
      }
      
      // Asegurarse de que id es un número válido
      if (isNaN(id) || id <= 0) {
        throw new Error('ID de orden inválido');
      }
      
      console.log("✅ ID extraído:", id);
      const url = `http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/obtener_orden.php?id=${id}`;
      console.log("🌐 URL:", url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log("📡 Respuesta recibida:", response.status, response.statusText);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("❌ Error en respuesta:", errorData);
        throw new Error(errorData.mensaje || `Error ${response.status}: No se pudieron cargar los detalles de la orden.`);
      }

      const data = await response.json();
      console.log("✅ Datos recibidos:", data);
      setSelectedOrderDetails(data);
    } catch (error) {
      console.error("❌ Error al cargar detalles:", error);
      addToast({ 
        title: 'Error', 
        message: error.message || 'Error al cargar los detalles de la orden.' 
      }, 'error');
      // Mantener el modal abierto para mostrar el estado de error
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleConfirmAction = async (action, reason = null) => {
    const item = action === 'approve' ? approvalModal.item : rejectionModal.item;
    if (!item) return;
    
    // --- ¡REFUERZO DE VALIDACIÓN! ---
    if (!user) {
      addToast({ 
        title: 'Error', 
        message: 'No se pudo identificar al usuario.' 
      }, 'error');
      return;
    }
    
    if (!user.id) {
      addToast({ 
        title: 'Error', 
        message: 'Usuario no autenticado.' 
      }, 'error');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Extraer el ID numérico si viene en formato OC-001
      let idOrden = item.id;
      if (typeof idOrden === 'string' && idOrden.startsWith('OC-')) {
        idOrden = idOrden.replace('OC-', '');
      }
      
      // Normalizar la acción
      const accion = action === 'approve' ? 'aprobar' : 'rechazar';
      
      // Llamar al nuevo endpoint de procesamiento de aprobación
      const response = await fetch('http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/procesar_aprobacion.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          id_orden: idOrden,
          accion: accion,
          motivo: reason, // Enviamos el motivo
          id_aprobador: user.id,      // <-- Dato crucial
          rol_aprobador: user.rol || user.role || 'Usuario'  // <-- Dato crucial
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || result.mensaje || 'Fallo al procesar la orden en el servidor.');
      }

      const title = action === 'approve' ? 'Orden Aprobada' : 'Orden Rechazada';
      addToast({ 
        title, 
        message: result.mensaje || `La orden ${item.id} ha sido procesada.` 
      }, 'success');
      
      // Llamar a la función del componente padre para actualizar la UI
      onAction(item.id, action);
      
    } catch (error) {
      addToast({ 
        title: 'Error', 
        message: error.message || 'Error al procesar la orden.' 
      }, 'error');
    } finally {
      setIsSubmitting(false);
      setApprovalModal({ isOpen: false, item: null });
      setRejectionModal({ isOpen: false, item: null });
    }
  };

  return (
    <>
      <OrderDetailsModal 
        isOpen={isDetailsOpen} 
        onClose={() => {
          setDetailsOpen(false);
          setSelectedOrderDetails(null);
        }} 
        order={selectedOrderDetails}
        isLoading={isLoadingDetails}
      />
      <ConfirmationModal
        isOpen={approvalModal.isOpen}
        onClose={() => setApprovalModal({ isOpen: false, item: null })}
        onConfirm={() => handleConfirmAction('approve')}
        title="Confirmar Aprobación"
        type="success"
        isLoading={isSubmitting}
      >
        <p>¿Estás seguro de que quieres aprobar la orden <strong className="text-slate-700 dark:text-white">{approvalModal.item?.id}</strong>?</p>
      </ConfirmationModal>
      
      <RejectionModal
        isOpen={rejectionModal.isOpen}
        onClose={() => setRejectionModal({ isOpen: false, item: null })}
        onConfirm={(reason) => handleConfirmAction('reject', reason)}
        isLoading={isSubmitting}
      />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">Panel de Aprobaciones</h1>
            <p className="text-text-muted-light dark:text-text-muted-dark mt-2">Revisa y gestiona las órdenes pendientes.</p>
          </div>
          <div className="relative w-full md:w-72">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark"/>
            <input 
              type="text" 
              placeholder="Buscar por ID o Solicitante..." 
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full pl-11 pr-4 py-2.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg focus:ring-2 focus:ring-primary/50 text-text-light dark:text-text-dark focus:outline-none"
            />
          </div>
        </header>
        
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[700px]">
              <thead className="border-b-2 border-border-light dark:border-border-dark bg-background-light dark:bg-slate-900/50">
                <tr>
                  <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">ID Orden</th>
                  <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Solicitante</th>
                  <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Fecha</th>
                  <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-right">Monto (QTZ)</th>
                  <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {currentApprovals.map((item) => (
                  <tr key={item.id} className="border-b border-border-light dark:border-border-dark hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="p-4 font-medium text-primary">{item.id}</td>
                    <td className="p-4 text-text-light dark:text-text-dark">{item.solicitante}</td>
                    <td className="p-4 text-text-muted-light dark:text-text-muted-dark">{new Date(item.date).toLocaleDateString('es-ES')}</td>
                    <td className="p-4 text-right font-mono text-text-light dark:text-text-dark">{parseFloat(item.total).toFixed(2)}</td>
                    <td className="p-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log("👁️ Botón de ver clicado para orden:", item);
                            handleView(item.id);
                          }} 
                          className="p-2 rounded-md text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                          title="Ver detalles"
                          type="button"
                        >
                          <FiEye/>
                        </button>
                        <button onClick={() => setApprovalModal({ isOpen: true, item })} className="p-2 rounded-md text-success hover:bg-success/10"><FiCheck/></button>
                        <button onClick={() => setRejectionModal({ isOpen: true, item })} className="p-2 rounded-md text-danger hover:bg-danger/10"><FiX/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={currentPage} 
            totalItems={filteredApprovals.length} 
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </div>
      </motion.div>
    </>
  );
};

export default Aprobaciones;

