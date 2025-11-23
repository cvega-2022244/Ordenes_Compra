// src/components/modals/OrderDetailsModal.jsx

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiLoader, FiFileText, FiTruck, FiCalendar, FiCheckCircle, FiAlertCircle, FiXCircle } from 'react-icons/fi';

// Componente de estado visualmente impactante
const StatusBanner = ({ status }) => {
  const config = {
    Aprobado: { icon: <FiCheckCircle size={24}/>, text: 'bg-success/10 text-success' },
    Rechazado: { icon: <FiXCircle size={24}/>, text: 'bg-danger/10 text-danger' },
    Pendiente: { icon: <FiAlertCircle size={24}/>, text: 'bg-warning/10 text-warning' },
  };
  const current = config[status] || config.Pendiente;
  return (
    <div className={`flex items-center gap-4 p-5 rounded-xl ${current.text}`}>
      {current.icon}
      <span className="font-bold text-xl">{status}</span>
    </div>
  );
};

const OrderDetailsModal = ({ isOpen, onClose, order, isLoading }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={onClose}
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-light dark:bg-surface-dark rounded-2xl shadow-2xl w-full max-w-4xl border border-border-light dark:border-border-dark flex flex-col max-h-[90vh]"
          >
            {/* --- CABECERA REFINADA --- */}
            <header className="flex justify-between items-center p-6 border-b border-border-light dark:border-border-dark flex-shrink-0">
              <div className="flex items-center gap-4">
                <FiFileText className="text-primary" size={28}/>
                <div>
                  <h2 className="text-2xl font-bold text-text-light dark:text-text-dark">Detalles de la Orden</h2>
                  <p className="text-sm text-text-muted-light dark:text-text-muted-dark font-mono">
                    {isLoading ? 'Cargando...' : (order?.codigo_orden || `OC-${String(order?.id || 0).padStart(3, '0')}`)}
                  </p>
                </div>
              </div>
              <button 
                onClick={onClose} 
                className="p-2 rounded-full text-text-muted-light dark:text-text-muted-dark hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <FiX size={20} />
              </button>
            </header>

            {/* --- CUERPO --- */}
            <div className="flex-grow p-8 overflow-y-auto space-y-10">
              {isLoading ? (
                <div className="flex justify-center items-center h-96">
                  <FiLoader className="animate-spin text-4xl text-primary"/>
                </div>
              ) : order ? (
                <>
                  {/* --- SECCIÓN DE ESTADO Y TOTAL --- */}
                  <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2">
                      <StatusBanner status={order.estado || 'Pendiente'} />
                    </div>
                    <div className="p-4 rounded-xl bg-background-light dark:bg-slate-900/50 text-center flex flex-col justify-center border border-border-light dark:border-border-dark">
                      <p className="text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">TOTAL DE LA ORDEN</p>
                      <p className="text-4xl font-bold text-primary mt-1">QTZ {parseFloat(order.total || 0).toFixed(2)}</p>
                    </div>
                  </section>
                  
                  {/* --- SECCIÓN DE INFORMACIÓN GENERAL REFINADA --- */}
                  <section>
                    <h3 className="text-lg font-bold text-text-light dark:text-text-dark mb-4">Información General</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-6 text-base p-6 bg-background-light dark:bg-slate-900/50 rounded-xl border border-border-light dark:border-border-dark">
                      <div>
                        <strong className="flex items-center gap-2 text-sm text-text-muted-light dark:text-text-muted-dark">
                          <FiTruck size={14}/> Proveedor:
                        </strong> 
                        <span className="font-semibold text-lg text-text-light dark:text-text-dark">
                          {order.nombre_proveedor || order.providerName || order.nombre || order.codigo_proveedor || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <strong className="block text-sm text-text-muted-light dark:text-text-muted-dark">Código:</strong> 
                        <span className="font-semibold text-lg font-mono text-text-light dark:text-text-dark">
                          {order.codigo_proveedor || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <strong className="flex items-center gap-2 text-sm text-text-muted-light dark:text-text-muted-dark">
                          <FiCalendar size={14}/> Fecha Documento:
                        </strong> 
                        <span className="font-semibold text-lg text-text-light dark:text-text-dark">
                          {order.fecha_documento ? new Date(order.fecha_documento).toLocaleDateString('es-ES') : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <strong className="flex items-center gap-2 text-sm text-text-muted-light dark:text-text-muted-dark">
                          <FiCalendar size={14}/> Fecha Vencimiento:
                        </strong> 
                        <span className="font-semibold text-lg text-text-light dark:text-text-dark">
                          {order.fecha_vencimiento ? new Date(order.fecha_vencimiento).toLocaleDateString('es-ES') : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* --- SECCIÓN DE ITEMS DE LA ORDEN (¡AQUÍ ESTÁ LA MEJORA!) --- */}
                  <section>
                    <h3 className="text-xl font-bold mb-4 border-b border-border-light dark:border-border-dark pb-3 text-text-light dark:text-text-dark">Items de la Orden</h3>
                    {order.items && order.items.length > 0 ? (
                      <div className="space-y-4">
                        {order.items.map((item, index) => {
                          // Mapear los centros de costo desde los diferentes nombres posibles
                          const departamento = item.CostingCode || item.centro_costo || item.departamento || '';
                          const area = item.CostingCode2 || item.area || '';
                          const division = item.CostingCode3 || item.division || '';
                          const subdivision = item.CostingCode4 || item.subdivision || '';
                          
                          return (
                            <div key={item.id || index} className="bg-background-light dark:bg-slate-900/50 rounded-xl border border-border-light dark:border-border-dark overflow-hidden">
                              {/* Fila Principal del Item */}
                              <div className="flex justify-between items-center p-4">
                                <div className="flex-1">
                                  <p className="font-bold text-lg text-text-light dark:text-text-dark">
                                    {item.descripcion_linea || item.descripcion || 'N/A'}
                                  </p>
                                  <div className="mt-2 space-y-1">
                                    {/* --- ¡LA MEJORA VISUAL! --- */}
                                    <p className="text-sm text-text-muted-light dark:text-text-muted-dark">
                                      {item.nombre_cuenta || 'Nombre de cuenta no disponible'}
                                    </p>
                                    <p className="text-xs text-text-muted-light/70 dark:text-text-muted-dark/70 font-mono">
                                      Cuenta: {item.codigo_cuenta || item.cuentaMayor || 'N/A'}
                                    </p>
                                    {item.centro_costo && (
                                      <p className="text-sm text-text-muted-light dark:text-text-muted-dark font-mono">
                                        C. Costo: {item.centro_costo}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right ml-4">
                                  <p className="font-mono font-bold text-lg text-primary">
                                    QTZ {parseFloat((item.cantidad || 1) * (item.precio_unitario || 0)).toFixed(2)}
                                  </p>
                                  <p className="text-xs text-text-muted-light dark:text-text-muted-dark font-mono">
                                    {parseFloat(item.cantidad || 1).toFixed(2)} x QTZ {parseFloat(item.precio_unitario || 0).toFixed(2)}
                                  </p>
                                </div>
                              </div>
                              
                              {/* --- ¡NUEVA SECCIÓN DE CENTROS DE COSTO! --- */}
                              {(departamento || area || division || subdivision) && (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-4 py-3 border-t border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-800/50">
                                  <div>
                                    <p className="text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-1">DEPARTAMENTO</p>
                                    <p className="text-sm font-medium text-text-light dark:text-text-dark">{departamento || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-1">ÁREA</p>
                                    <p className="text-sm font-medium text-text-light dark:text-text-dark">{area || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-1">DIVISIÓN</p>
                                    <p className="text-sm font-medium text-text-light dark:text-text-dark">{division || 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-text-muted-light dark:text-text-muted-dark mb-1">SUB-DIVISIÓN</p>
                                    <p className="text-sm font-medium text-text-light dark:text-text-dark">{subdivision || 'N/A'}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center p-8 text-text-muted-light dark:text-text-muted-dark border border-border-light dark:border-border-dark rounded-lg bg-background-light dark:bg-slate-900/50">
                        No hay items en esta orden
                      </div>
                    )}
                  </section>

                  {/* --- SECCIÓN DE COMENTARIOS --- */}
                  {order.comentarios && (
                    <section>
                      <h3 className="text-lg font-bold text-text-light dark:text-text-dark mb-2">Comentarios</h3>
                      <p className="text-base text-text-muted-light dark:text-text-muted-dark p-4 bg-background-light dark:bg-slate-900/50 rounded-lg border border-border-light dark:border-border-dark">
                        {order.comentarios}
                      </p>
                    </section>
                  )}
                </>
              ) : (
                <div className="text-center p-16 text-text-light dark:text-text-dark">Error al cargar los detalles.</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OrderDetailsModal;
