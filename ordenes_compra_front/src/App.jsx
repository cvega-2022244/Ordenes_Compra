// src/App.jsx
import { Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CrearOrden from './pages/CrearOrden';
import MisOrdenes from './pages/MisOrdenes';
import Configuracion from './pages/Configuracion';
import Aprobaciones from './pages/Aprobaciones';
import GestionUsuarios from './pages/GestionUsuarios';
import TrazabilidadOrden from './pages/TrazabilidadOrden';
import HistorialAprobaciones from './pages/HistorialAprobaciones';
import TodasOrdenes from './pages/TodasOrdenes';

function App() {
  const [pendingApprovals, setPendingApprovals] = useState([]);

  // Cargar órdenes pendientes desde la API
  useEffect(() => {
    const loadPendingApprovals = async () => {
      try {
        // Obtener el usuario desde sessionStorage
        const user = JSON.parse(sessionStorage.getItem('user') || '{}');
        
        if (!user.id) {
          setPendingApprovals([]);
          return;
        }
        
        // Usar ruta relativa cuando estemos en desarrollo (Vite proxy) o absoluta en producción
        const apiUrl = import.meta.env.DEV 
          ? `/Proyecto_ordenes_compra/ordenes_compra_back/api/ordenes_pendientes.php?user_id=${user.id}`
          : `http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/ordenes_pendientes.php?user_id=${user.id}`;
        const response = await fetch(apiUrl);
        
        // Verificar si la respuesta es JSON antes de parsear
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          const text = await response.text();
          console.error("Respuesta no es JSON:", text.substring(0, 200));
          setPendingApprovals([]);
          return;
        }
        
        if (response.ok) {
          const data = await response.json();
          // Asegurar que siempre sea un array y formatear los IDs
          const formattedData = Array.isArray(data) ? data.map(item => ({
            ...item,
            id: item.id ? (typeof item.id === 'string' ? item.id : `OC-${String(item.id).padStart(3, '0')}`) : item.id
          })) : [];
          setPendingApprovals(formattedData);
        } else {
          // Si hay error, establecer array vacío para no romper la UI
          const errorData = await response.json().catch(() => ({}));
          console.error('Error al cargar órdenes pendientes:', errorData);
          setPendingApprovals([]);
        }
      } catch (error) {
        // Solo mostrar error si no es un error de conexión esperado (servidor no disponible)
        if (error.message && !error.message.includes('Failed to fetch')) {
          console.error('Error al cargar órdenes pendientes:', error);
        }
        // En caso de error, establecer array vacío para no romper la UI
        setPendingApprovals([]);
      }
    };

    loadPendingApprovals();
    // Recargar cada 30 segundos para mantener actualizado
    const interval = setInterval(loadPendingApprovals, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleApprovalAction = (orderId, action) => {
    // Actualizar la lista localmente removiendo la orden procesada
    setPendingApprovals(current => current.filter(item => item.id !== orderId));
  };
  
  return (
    <Routes>
      {/* Rutas Públicas */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      {/* Rutas Protegidas */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="crear-orden" element={<CrearOrden />} />
          <Route path="ordenes" element={<MisOrdenes />} />
          <Route path="aprobaciones" element={<Aprobaciones approvals={pendingApprovals} onAction={handleApprovalAction} />} />
          <Route path="historial-aprobaciones" element={<HistorialAprobaciones />} />
          <Route path="todas-las-ordenes" element={<TodasOrdenes />} />
          <Route path="gestion-usuarios" element={<GestionUsuarios />} />
          <Route path="configuracion" element={<Configuracion />} />
          <Route path="orden/trazabilidad/:orderId" element={<TrazabilidadOrden />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
