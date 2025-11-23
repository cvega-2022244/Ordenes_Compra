// src/pages/TrazabilidadOrden.jsx

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiFileText, FiUser, FiClock, FiCheckCircle, FiArrowUpCircle, FiXCircle, FiMessageSquare } from 'react-icons/fi';
import { useParams, Link } from 'react-router-dom';
import { useNotifier } from '../context/NotificationContext';

// Componente para cada evento en la línea de tiempo
const TimelineEvent = ({ evento, isLast }) => {
  const getIcon = (accion) => {
    if (accion.includes('Aprobada')) return <FiCheckCircle />;
    if (accion.includes('Rechazada')) return <FiXCircle />;
    if (accion.includes('Pendiente')) return <FiArrowUpCircle />;
    return <FiFileText />;
  };

  return (
    <div className="flex gap-6">
      {/* Icono y Línea Vertical */}
      <div className="flex flex-col items-center">
        <div className="flex-shrink-0 w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center ring-4 ring-background-light dark:ring-background-dark">
          {getIcon(evento.accion)}
        </div>
        {!isLast && <div className="w-px h-full bg-border-light dark:bg-border-dark mt-2"></div>}
      </div>
      
      {/* Contenido del Evento */}
      <div className="pb-12">
        <p className="font-bold text-lg text-text-light dark:text-text-dark">{evento.accion}</p>
        <div className="flex items-center gap-4 mt-2 text-sm text-text-muted-light dark:text-text-muted-dark">
          <span className="flex items-center gap-2">
            <FiUser size={14}/> Realizado por: {evento.nombre_completo}
          </span>
          <span className="flex items-center gap-2">
            <FiClock size={14}/> Fecha: {new Date(evento.fecha_evento).toLocaleString('es-ES', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
        </div>
        
        {/* --- ¡AQUÍ SE MUESTRA EL MOTIVO! --- */}
        {evento.comentarios && (
          <div className="mt-3 p-3 bg-background-light dark:bg-slate-900/50 rounded-lg border border-border-light dark:border-border-dark">
            <p className="text-sm font-semibold flex items-center gap-2 text-text-light dark:text-text-dark">
              <FiMessageSquare size={14}/> Motivo:
            </p>
            <p className="text-sm text-text-muted-light dark:text-text-muted-dark mt-1">{evento.comentarios}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const TrazabilidadOrden = () => {
  const { orderId } = useParams();
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useNotifier();

  useEffect(() => {
    const fetchHistorial = async () => {
      setLoading(true);
      try {
        // Extraer el ID numérico si viene en formato OC-001
        let idNumerico = orderId;
        if (typeof orderId === 'string' && orderId.startsWith('OC-')) {
          idNumerico = orderId.replace('OC-', '');
        }
        
        const response = await fetch(
          `http://localhost:80/Proyecto_ordenes_compra/ordenes_compra_back/api/historial_orden.php?id=${idNumerico}`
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
          message: 'No se pudo cargar el historial de la orden.' 
        }, 'error');
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchHistorial();
    }
  }, [orderId, addToast]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      <header className="mb-10">
        <Link 
          to="/ordenes" 
          className="text-sm text-primary hover:underline mb-2 inline-block flex items-center gap-1"
        >
          ‹ Volver a Mis Órdenes
        </Link>
        <h1 className="text-4xl md:text-5xl font-bold text-text-light dark:text-text-dark">
          Trazabilidad de la Orden
        </h1>
        <p className="text-text-muted-light dark:text-text-muted-dark mt-2 font-mono">
          ID de Orden: {orderId}
        </p>
      </header>

      {loading ? (
        <div className="text-center p-8 text-text-muted-light dark:text-text-muted-dark">
          Cargando historial...
        </div>
      ) : historial.length === 0 ? (
        <div className="bg-surface-light dark:bg-surface-dark p-8 rounded-2xl shadow-lg border border-border-light dark:border-border-dark text-center">
          <p className="text-text-muted-light dark:text-text-muted-dark">
            No hay historial disponible para esta orden.
          </p>
        </div>
      ) : (
        <div className="bg-surface-light dark:bg-surface-dark p-8 rounded-2xl shadow-lg border border-border-light dark:border-border-dark">
          <div className="max-w-3xl">
            {historial.map((evento, index) => (
              <TimelineEvent 
                key={index} 
                evento={evento} 
                isLast={index === historial.length - 1} 
              />
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default TrazabilidadOrden;
