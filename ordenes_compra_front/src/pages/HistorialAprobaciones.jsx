// src/pages/HistorialAprobaciones.jsx

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNotifier } from '../context/NotificationContext';
import { useHeader } from '../context/HeaderContext';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/common/Pagination';
import StatusFilter from '../components/common/StatusFilter';
import { FiSearch, FiLoader } from 'react-icons/fi';

const StatusPill = ({ status }) => {
  const statusStyles = {
    Aprobado: 'bg-success/10 text-success',
    Pendiente: 'bg-warning/10 text-warning',
    Rechazado: 'bg-danger/10 text-danger',
  };

  return <span className={`px-3 py-1 text-xs font-bold rounded-full ${statusStyles[status] || statusStyles['Pendiente']}`}>{status}</span>;
};

const HistorialAprobaciones = () => {
  const { addToast } = useNotifier();
  const { setHeaderContent } = useHeader();
  const { user } = useAuth();

  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [statusFilter, setStatusFilter] = useState('Todos');

  useEffect(() => {
    setHeaderContent(null);
    return () => setHeaderContent(null);
  }, [setHeaderContent]);

  useEffect(() => {
    const fetchHistorial = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(
          `http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/historial_aprobaciones.php?user_id=${user.id}`
        );

        if (!response.ok) {
          throw new Error('Error al obtener el historial');
        }

        const data = await response.json();
        setHistorial(data);
      } catch (error) {
        console.error('Error al cargar historial:', error);
        addToast({ 
          title: 'Error', 
          message: 'No se pudo cargar el historial de aprobaciones.' 
        }, 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchHistorial();
  }, [user, addToast]);

  // --- ¡LÓGICA DE FILTRADO COMBINADO! ---
  const filteredHistorial = historial
    .filter(item => {
      // Filtrar por estado
      if (statusFilter !== 'Todos') {
        const estado = item.estado || '';
        return estado.toLowerCase() === statusFilter.toLowerCase();
      }
      return true;
    })
    .filter(item => {
      // Filtrar por búsqueda
      const codigoStr = (item.codigo_orden || '').toString().toLowerCase();
      const proveedorStr = (item.nombre_proveedor || item.codigo_proveedor || '').toString().toLowerCase();
      const searchLower = searchTerm.toLowerCase();
      return codigoStr.includes(searchLower) || proveedorStr.includes(searchLower);
    });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentHistorial = filteredHistorial.slice(indexOfFirstItem, indexOfLastItem);

  const handleItemsPerPageChange = (number) => {
    setItemsPerPage(number);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <FiLoader className="animate-spin text-4xl text-primary" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">
            Historial de Aprobaciones
          </h1>
          <p className="text-text-muted-light dark:text-text-muted-dark mt-2">
            Revisa todas las órdenes que has aprobado o rechazado.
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
              placeholder="Buscar por código o proveedor..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full md:w-64 pl-11 pr-4 py-2.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary/50 focus:outline-none"
            />
          </div>
        </div>
      </header>

      {historial.length === 0 ? (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark p-8 text-center">
          <p className="text-text-muted-light dark:text-text-muted-dark">
            No has aprobado o rechazado ninguna orden aún.
          </p>
        </div>
      ) : (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-lg border border-border-light dark:border-border-dark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[800px]">
              <thead className="border-b-2 border-border-light dark:border-border-dark">
                <tr>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Código Orden</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Proveedor</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Total (QTZ)</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark text-center">Estado</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Acción</th>
                  <th className="p-5 text-sm font-semibold text-text-muted-light dark:text-text-muted-dark">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {currentHistorial.map((item) => (
                  <tr key={item.id} className="border-b border-border-light dark:border-border-dark hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="p-5 font-medium text-primary">{item.codigo_orden || `OC-${String(item.id).padStart(3, '0')}`}</td>
                    <td className="p-5 text-text-light dark:text-text-dark">{item.nombre_proveedor || item.codigo_proveedor}</td>
                    <td className="p-5 font-mono text-text-light dark:text-text-dark">{parseFloat(item.total || 0).toFixed(2)}</td>
                    <td className="p-5 text-center"><StatusPill status={item.estado} /></td>
                    <td className="p-5 text-sm text-text-muted-light dark:text-text-muted-dark">{item.accion}</td>
                    <td className="p-5 text-sm text-text-muted-light dark:text-text-muted-dark">
                      {new Date(item.fecha_aprobacion).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={currentPage} 
            totalItems={filteredHistorial.length} 
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </div>
      )}
    </motion.div>
  );
};

export default HistorialAprobaciones;

