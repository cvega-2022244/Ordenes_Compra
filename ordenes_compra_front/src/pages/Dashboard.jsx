// src/pages/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useHeader } from '../context/HeaderContext';
import StatCard from '../components/dashboard/StatCard';
import OrdersChart from '../components/dashboard/OrdersChart';
import ActionItems from '../components/dashboard/ActionItems';
import OrdersStatusChart from '../components/dashboard/OrdersStatusChart';
import TimeFilter from '../components/dashboard/TimeFilter';
import { FiFileText, FiAlertCircle, FiCheckCircle, FiDollarSign, FiLoader } from 'react-icons/fi';

const containerVariants = { 
  hidden: { opacity: 1 }, 
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } } 
};

const itemVariants = { 
  hidden: { opacity: 1, y: 0 }, 
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } } 
};

// Datos iniciales vacíos (valores en 0)
const emptyDashboardData = {
  stats: { 
    total: '0', 
    pendientes: '0', 
    aprobadas: '0', 
    gasto: 'Q0K' 
  },
  statusData: [
    { name: 'Aprobadas', value: 0 },
    { name: 'Pendientes', value: 0 },
    { name: 'Rechazadas', value: 0 }
  ],
  gastoPorDepartamento: []
};

const Dashboard = () => {
  const { user } = useAuth();
  const { setHeaderContent } = useHeader();
  const [timeFilter, setTimeFilter] = useState('Todos');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- ¡LÓGICA DE CARGA DE DATOS DINÁMICA! ---
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/dashboard.php?filter=${encodeURIComponent(timeFilter)}`
        );
        
        // Verificar el tipo de contenido
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          console.error("Error: El servidor devolvió HTML en lugar de JSON:", text.substring(0, 200));
          setDashboardData(emptyDashboardData);
          setLoading(false);
          return;
        }
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error("Error en la respuesta del servidor:", errorData);
          throw new Error(errorData.mensaje || 'Error al obtener datos del dashboard');
        }
        
        const data = await response.json();
        console.log("📊 Datos recibidos del dashboard:", data);
        console.log("📊 Stats recibidos:", data.stats);
        console.log("📊 StatusData recibido:", data.statusData);
        console.log("📊 GastoPorDepartamento recibido:", data.gastoPorDepartamento);
        
        // Asegurar que todos los campos estén presentes y normalizar los valores
        const formattedData = {
          stats: {
            total: String(data.stats?.total ?? 0),
            pendientes: String(data.stats?.pendientes ?? 0),
            aprobadas: String(data.stats?.aprobadas ?? 0),
            gasto: data.stats?.gasto || 'Q0.00'
          },
          statusData: (data.statusData || [
            { name: 'Aprobadas', value: 0 },
            { name: 'Pendientes', value: 0 },
            { name: 'Rechazadas', value: 0 }
          ]).map(item => ({
            name: item.name,
            value: Number(item.value) || 0  // Asegurar que value sea un número
          })),
          gastoPorDepartamento: data.gastoPorDepartamento || []
        };
        
        console.log("✅ StatusData normalizado:", formattedData.statusData);
        
        console.log("✅ Datos formateados para el dashboard:", formattedData);
        setDashboardData(formattedData);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setDashboardData(emptyDashboardData);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [timeFilter]); // Se vuelve a ejecutar cada vez que cambia el filtro de tiempo

  useEffect(() => {
    setHeaderContent(
      <>
        <div>
          <h1 className="text-2xl font-bold text-text-light dark:text-text-dark">Dashboard</h1>
          <p className="text-sm text-text-muted-light dark:text-text-muted-dark">
            Bienvenido de nuevo, <span className="font-semibold text-primary">{user?.nombre_completo || user?.name || 'Usuario'}</span>.
          </p>
        </div>
        <TimeFilter activeFilter={timeFilter} onFilterChange={setTimeFilter} />
      </>
    );
    // Limpiar el header cuando el componente se desmonte
    return () => setHeaderContent(null);
  }, [user, timeFilter, setHeaderContent]);

  return (
    <motion.div 
      variants={containerVariants} 
      initial="hidden" 
      animate="visible" 
      key={`dashboard-container-${timeFilter}`}
    >
      {loading ? (
        <div className="flex justify-center items-center h-96">
          <FiLoader className="animate-spin text-5xl text-primary"/>
        </div>
      ) : dashboardData ? (
        <>
          {/* Debug: Mostrar datos en consola */}
          {console.log("🎨 Renderizando dashboard con datos:", dashboardData)}
          {/* --- Layout de Grid Principal --- */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            
            {/* --- Columna Izquierda: KPIs y Gráfico Principal --- */}
            <div className="xl:col-span-2 flex flex-col gap-8">
              <motion.div 
                variants={containerVariants} 
                initial="hidden" 
                animate="visible"
                className="grid grid-cols-1 sm:grid-cols-2 gap-6"
              >
                <motion.div variants={itemVariants} key="stat-total">
                  <StatCard icon={<FiFileText />} title="Órdenes Totales" value={dashboardData.stats.total} />
                </motion.div>
                <motion.div variants={itemVariants} key="stat-pendientes">
                  <StatCard icon={<FiAlertCircle />} title="Pendientes" value={dashboardData.stats.pendientes} />
                </motion.div>
                <motion.div variants={itemVariants} key="stat-aprobadas">
                  <StatCard icon={<FiCheckCircle />} title="Aprobadas" value={dashboardData.stats.aprobadas} />
                </motion.div>
                <motion.div variants={itemVariants} key="stat-gasto">
                  <StatCard icon={<FiDollarSign />} title="Gasto" value={dashboardData.stats.gasto} />
                </motion.div>
              </motion.div>
              
              <motion.div 
                variants={itemVariants} 
                initial="hidden"
                animate="visible"
                key="chart-departamento" 
                className="bg-surface-light dark:bg-surface-dark p-6 rounded-2xl shadow-xl border border-border-light dark:border-border-dark"
              >
                <h3 className="font-semibold text-text-light dark:text-text-dark mb-4">Gasto por Departamento</h3>
                <OrdersChart data={dashboardData.gastoPorDepartamento || []} />
              </motion.div>
            </div>

            {/* --- Columna Derecha: Resumen de Estados y Acciones --- */}
            <div className="flex flex-col gap-8">
              <motion.div 
                variants={itemVariants} 
                initial="hidden"
                animate="visible"
                key="status-chart"
              >
                <OrdersStatusChart data={dashboardData.statusData} />
              </motion.div>
              <motion.div 
                variants={itemVariants} 
                initial="hidden"
                animate="visible"
                key="action-items"
              >
                <ActionItems />
              </motion.div>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center p-8 text-text-muted-light dark:text-text-muted-dark">
          No se pudieron cargar los datos del dashboard.
        </div>
      )}
    </motion.div>
  );
};

export default Dashboard;
