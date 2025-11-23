// src/pages/TodasOrdenes.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useHeader } from '../context/HeaderContext'; // Importar el hook del header global
import Pagination from '../components/common/Pagination';
import { FiSearch, FiEye } from 'react-icons/fi';
import StatusFilter from '../components/common/StatusFilter';

const StatusPill = ({ status }) => {
  const statusStyles = {
    Aprobado: 'bg-success/10 text-success',
    Pendiente: 'bg-warning/10 text-warning',
    Rechazado: 'bg-danger/10 text-danger',
  };
  return <span className={`px-3 py-1 text-xs font-bold rounded-full ${statusStyles[status] || 'bg-gray-100 text-gray-600'}`}>{status}</span>;
};

const TodasOrdenes = () => {
  const { setHeaderContent } = useHeader(); // Hook para controlar el header global
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');

  // --- 1. Limpiar el Header Global ---
  useEffect(() => {
    setHeaderContent(null);
    return () => setHeaderContent(null);
  }, [setHeaderContent]);

  // --- 2. Cargar Datos ---
  useEffect(() => {
    const fetchAllOrders = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost/PROYECTO_ORDENES_COMPRA/ordenes_compra_back/api/todas_las_ordenes.php');
        if (!response.ok) throw new Error('Error al cargar órdenes');
        const data = await response.json();
        setOrders(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchAllOrders();
  }, []);

  // --- 3. Lógica de Filtrado ---
  const filteredOrders = orders
    .filter(order => statusFilter === 'Todos' || order.estado === statusFilter)
    .filter(order => 
      (order.codigo_orden || order.id || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.nombre_proveedor || order.codigo_proveedor || order.provider || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.creador || '').toString().toLowerCase().includes(searchTerm.toLowerCase())
    );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Resetear página al buscar
  };

  // --- 4. Renderizado ---
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">
            Todas las Órdenes
          </h1>
          <p className="text-text-muted-light dark:text-text-muted-dark mt-2">
            Visualiza y gestiona todas las órdenes del sistema.
          </p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <StatusFilter activeFilter={statusFilter} onFilterChange={(filter) => {
            setStatusFilter(filter);
            setCurrentPage(1); // Resetear página al cambiar filtro
          }} />
          <div className="relative w-full md:w-auto">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark"/>
            <input 
              type="text" 
              placeholder="Buscar por ID, Proveedor..." 
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full md:w-64 pl-11 pr-4 py-2.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/50 focus:outline-none"
            />
          </div>
        </div>
      </header>

      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead className="border-b-2 border-border-light dark:border-border-dark bg-background-light dark:bg-slate-900/50">
              <tr>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">ID Orden</th>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">Proveedor</th>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">Creado por</th>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider">Fecha</th>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider text-right">Total (QTZ)</th>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider text-center">Estado</th>
                <th className="p-4 text-xs font-bold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                  <tr><td colSpan="7" className="p-8 text-center">Cargando...</td></tr>
              ) : currentOrders.length > 0 ? (
                currentOrders.map((order) => (
                  <tr key={order.id || order.codigo_orden} className="border-b border-border-light dark:border-border-dark hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-4 font-semibold text-primary">{order.codigo_orden || order.id}</td>
                    <td className="p-4 text-text-light dark:text-text-dark">{order.nombre_proveedor || order.codigo_proveedor || order.provider || 'N/A'}</td>
                    <td className="p-4 text-text-light dark:text-text-dark">{order.creador || 'N/A'}</td>
                    <td className="p-4 text-text-muted-light dark:text-text-muted-dark">{order.fecha_creacion ? new Date(order.fecha_creacion).toLocaleDateString('es-ES') : 'N/A'}</td>
                    <td className="p-4 text-right font-mono text-text-light dark:text-text-dark">{order.total ? parseFloat(order.total).toFixed(2) : '0.00'}</td>
                    <td className="p-4 text-center"><StatusPill status={order.estado || order.status} /></td>
                    <td className="p-4 text-center">
                      <button 
                        className="p-2 rounded-lg text-text-muted-light dark:text-text-muted-dark hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                        title="Ver detalles"
                      >
                          <FiEye size={18}/>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="7" className="p-8 text-center text-text-muted-light">No se encontraron órdenes.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        
        <Pagination 
            currentPage={currentPage}
            totalItems={filteredOrders.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(val) => { setItemsPerPage(val); setCurrentPage(1); }}
        />
      </div>
    </motion.div>
  );
};

export default TodasOrdenes;

