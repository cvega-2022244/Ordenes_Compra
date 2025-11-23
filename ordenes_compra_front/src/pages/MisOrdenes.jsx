// src/pages/MisOrdenes.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { useNotifier } from '../context/NotificationContext';
import { useHeader } from '../context/HeaderContext';
import ConfirmationModal from '../components/modals/ConfirmationModal';
import OrderDetailsModal from '../components/modals/OrderDetailsModal';
import Pagination from '../components/common/Pagination';
import StatusFilter from '../components/common/StatusFilter';
import { FiSearch, FiPlus, FiEye, FiEdit3, FiTrash2, FiInbox } from 'react-icons/fi';

const StatusPill = ({ status }) => {
  const statusStyles = {
    Aprobado: 'bg-success/10 text-success',
    Pendiente: 'bg-warning/10 text-warning',
    Rechazado: 'bg-danger/10 text-danger',
  };

  return <span className={`px-3 py-1 text-xs font-bold rounded-full ${statusStyles[status]}`}>{status}</span>;
};

const MisOrdenes = () => {
  const navigate = useNavigate();
  const { addToast } = useNotifier();
  const { setHeaderContent } = useHeader();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderToInteract, setOrderToInteract] = useState(null);
  const [isConfirmOpen, setConfirmOpen] = useState(false);
  const [isDetailsOpen, setDetailsOpen] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [statusFilter, setStatusFilter] = useState('Todos');

  // Cargar órdenes del backend
  useEffect(() => {
    const loadOrders = async () => {
      try {
        const user = JSON.parse(sessionStorage.getItem('user') || '{}');
        
        if (!user.id) {
          addToast({ title: 'Error', message: 'Usuario no autenticado.' }, 'error');
          setLoading(false);
          return;
        }

        const response = await fetch(`http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/mis_ordenes.php?user_id=${user.id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        // Verificar si la respuesta es JSON antes de parsear
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          const text = await response.text();
          console.error("Respuesta no es JSON:", text.substring(0, 200));
          throw new Error('El servidor devolvió una respuesta inválida. Verifica que el endpoint esté funcionando correctamente.');
        }

        if (response.ok) {
          const data = await response.json();
          setOrders(data);
        } else {
          const result = await response.json();
          addToast({ title: 'Error', message: result.mensaje || 'Error al cargar las órdenes.' }, 'error');
        }
      } catch (error) {
        console.error("Error de conexión:", error);
        addToast({ title: 'Error', message: error.message || 'Error de conexión con el servidor.' }, 'error');
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [addToast]);

  // --- ¡LÓGICA DE FILTRADO COMBINADO! ---
  const filteredOrders = orders
    .filter(order => {
      // Filtrar por estado
      if (statusFilter !== 'Todos') {
        const estado = order.status || order.estado || '';
        return estado.toLowerCase() === statusFilter.toLowerCase();
      }
      return true;
    })
    .filter(order => {
      // Filtrar por búsqueda
      const providerStr = (order.provider || order.nombre_proveedor || '').toString().toLowerCase();
      const idStr = (order.id || order.codigo_orden || '').toString().toLowerCase();
      const searchLower = searchTerm.toLowerCase();
      return providerStr.includes(searchLower) || idStr.includes(searchLower);
    });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);

  // --- ¡NUEVA FUNCIÓN! ---
  const handleItemsPerPageChange = (number) => {
    setItemsPerPage(number);
    setCurrentPage(1); // Resetear a la primera página para evitar errores
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  // Limpiar el Header Global
  useEffect(() => {
    setHeaderContent(null);
    return () => setHeaderContent(null);
  }, [setHeaderContent]);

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
      const url = `http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/obtener_orden.php?id=${id}`;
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
  
  const handleEdit = (order) => {
    // --- CORRECCIÓN AQUÍ ---
    // Navega a la página correcta '/crear-orden'
    navigate('/crear-orden', { state: { orderToEdit: order } });
  };

  const openDeleteConfirm = (order) => {
    setOrderToInteract(order);
    setConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!orderToInteract) {
      setConfirmOpen(false);
      return;
    }

    try {
      const user = JSON.parse(sessionStorage.getItem('user') || '{}');
      
      if (!user.id) {
        addToast({ title: 'Error', message: 'Usuario no autenticado.' }, 'error');
        setConfirmOpen(false);
        return;
      }

      const response = await fetch('http://localhost:81/Proyecto_ordenes_compra/ordenes_compra_back/api/ordenes.php', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          usuario_id: user.id,
          orden_id: orderToInteract.id 
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setOrders(orders.filter(order => order.id !== orderToInteract.id));
        addToast({ 
          title: 'Eliminación Exitosa', 
          message: result.mensaje || `La orden ${orderToInteract.id} ha sido eliminada.` 
        }, 'success');
      } else {
        addToast({ title: 'Error', message: result.mensaje || 'Error al eliminar la orden.' }, 'error');
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      addToast({ title: 'Error', message: 'Error de conexión con el servidor.' }, 'error');
    }

    setConfirmOpen(false);
    setOrderToInteract(null);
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
      <ConfirmationModal isOpen={isConfirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={confirmDelete} title="Confirmar Eliminación">
        <p>¿Estás seguro de que quieres eliminar la orden <strong className="text-slate-700 dark:text-white">{orderToInteract?.id}</strong>? Esta acción no se puede deshacer.</p>
      </ConfirmationModal>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">
              Mis Órdenes de Servicio
            </h1>
            <p className="text-text-muted-light dark:text-text-muted-dark mt-2">
              Gestiona y revisa todas tus órdenes.
            </p>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
            <StatusFilter activeFilter={statusFilter} onFilterChange={(filter) => {
              setStatusFilter(filter);
              setCurrentPage(1);
            }} />
            <div className="relative w-full md:w-auto">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark"/>
              <input 
                type="text" 
                placeholder="Buscar por ID o Proveedor..." 
                className="w-full md:w-64 pl-11 pr-4 py-2.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/50 focus:outline-none"
                value={searchTerm}
                onChange={handleSearchChange}
              />
            </div>
            <Link to="/crear-orden" className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-primary rounded-lg shadow-md hover:bg-primary-dark transition-all transform hover:scale-105">
              <FiPlus/> Nueva Orden
            </Link>
          </div>
        </header>

        {loading ? (
          <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark p-8 text-center">
            <p className="text-text-muted-light dark:text-text-muted-dark">Cargando órdenes...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark p-16 text-center">
            <FiInbox className="mx-auto text-5xl text-slate-400 mb-4"/>
            <h3 className="text-xl font-semibold text-text-light dark:text-text-dark">No hay órdenes que mostrar</h3>
            <p className="text-text-muted-light dark:text-text-muted-dark mt-1">
              {searchTerm ? 'Intenta con otro término de búsqueda.' : 'Crea una nueva orden para empezar.'}
            </p>
          </div>
        ) : (
          <motion.div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[700px]">
                <thead className="border-b-2 border-border-light dark:border-border-dark bg-background-light dark:bg-slate-900/50">
                  <tr>
                    <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">ID Orden</th>
                    <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Proveedor</th>
                    <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Fecha</th>
                    <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-right">Total (QTZ)</th>
                    <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-center">Estado</th>
                    <th className="p-4 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {currentOrders.map((order) => {
                    // --- ¡LA LÓGICA DE BLOQUEO CLAVE! ---
                    // Determinar si la orden es editable y eliminable según su etapa_aprobacion
                    const etapaAprobacion = order.etapa_aprobacion || order.status || 'Pendiente';
                    const isEditable = etapaAprobacion === 'Pendiente Jefe' || etapaAprobacion === 'Pendiente Compras' || 
                                      (!order.etapa_aprobacion && (etapaAprobacion === 'Pendiente'));
                    const isDeletable = etapaAprobacion === 'Pendiente Jefe' || etapaAprobacion === 'Pendiente Compras' || 
                                       (!order.etapa_aprobacion && (etapaAprobacion === 'Pendiente'));
                    
                    return (
                      <tr key={order.id} className="border-b border-border-light dark:border-border-dark hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="p-4 font-medium text-primary">
                          <Link 
                            to={`/orden/trazabilidad/${order.id}`} 
                            className="hover:underline"
                          >
                            {order.id}
                          </Link>
                        </td>
                        <td className="p-4 text-text-light dark:text-text-dark">{order.provider}</td>
                        <td className="p-4 text-text-muted-light dark:text-text-muted-dark">{new Date(order.date).toLocaleDateString('es-ES')}</td>
                        <td className="p-4 text-right font-mono text-text-light dark:text-text-dark">{parseFloat(order.total).toFixed(2)}</td>
                        <td className="p-4 text-center"><StatusPill status={order.status} /></td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button 
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                console.log("👁️ Botón de ver clicado para orden:", order);
                                handleView(order.id);
                              }} 
                              className="p-2 rounded-md text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                              title="Ver detalles"
                              type="button"
                            >
                              <FiEye/>
                            </button>
                            
                            {/* Botón de Editar Condicional */}
                            <button 
                              onClick={() => handleEdit(order)} 
                              disabled={!isEditable}
                              className={`p-2 rounded-md transition-colors ${
                                isEditable 
                                  ? 'text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-600' 
                                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                              }`}
                              title={isEditable ? "Editar orden" : "No se puede editar una orden que ya fue aprobada"}
                            >
                              <FiEdit3/>
                            </button>
                            
                            {/* Botón de Eliminar Condicional */}
                            <button 
                              onClick={() => openDeleteConfirm(order)} 
                              disabled={!isDeletable}
                              className={`p-2 rounded-md transition-colors ${
                                isDeletable 
                                  ? 'text-danger hover:bg-danger/10' 
                                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                              }`}
                              title={isDeletable ? "Eliminar orden" : "No se puede eliminar una orden que ya fue aprobada"}
                            >
                              <FiTrash2/>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination 
              currentPage={currentPage} 
              totalItems={filteredOrders.length} 
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={handleItemsPerPageChange}
            />
          </motion.div>
        )}
      </motion.div>
    </>
  );
};

export default MisOrdenes;
