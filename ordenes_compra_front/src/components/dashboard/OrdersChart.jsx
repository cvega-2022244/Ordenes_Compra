// src/components/dashboard/OrdersChart.jsx
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { FiBarChart2, FiTrendingUp } from 'react-icons/fi';
import { motion } from 'framer-motion';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/80 backdrop-blur-sm p-3 rounded-lg border border-slate-700">
        <p className="label text-white font-semibold">{`${label}`}</p>
        <p className="intro text-primary">{`Monto: QTZ ${payload[0].value.toLocaleString()}`}</p>
      </div>
    );
  }
  return null;
};

const EmptyState = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center h-72 py-12"
    >
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-primary/10 rounded-full blur-2xl"></div>
        <div className="relative bg-gradient-to-br from-primary/20 to-primary/5 p-6 rounded-2xl border border-primary/20">
          <FiBarChart2 className="text-6xl text-primary/60" />
        </div>
      </div>
      <h4 className="text-lg font-semibold text-text-light dark:text-text-dark mb-2">
        No hay datos aún
      </h4>
      <p className="text-sm text-text-muted-light dark:text-text-muted-dark text-center max-w-xs">
        Cuando crees órdenes de compra, verás aquí un análisis de gastos por departamento.
      </p>
      <div className="mt-4 flex items-center gap-2 text-xs text-primary/70">
        <FiTrendingUp />
        <span>Los datos aparecerán automáticamente</span>
      </div>
    </motion.div>
  );
};

const OrdersChart = ({ data = [] }) => {
  // Si no hay datos, mostrar mensaje mejorado
  // Verificar si el array está vacío o si todos los valores son 0
  const hasData = data && data.length > 0 && data.some(item => item['Monto (QTZ)'] > 0);
  
  if (!hasData) {
    return <EmptyState />;
  }

  return (
    <div style={{ width: '100%', height: 300, minHeight: 300 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <defs>
            <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00A9FF" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#00A9FF" stopOpacity={0.1}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(71, 85, 105, 0.3)' }} />
          <Bar dataKey="Monto (QTZ)" radius={[8, 8, 0, 0]} fill="url(#colorUv)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default OrdersChart;
