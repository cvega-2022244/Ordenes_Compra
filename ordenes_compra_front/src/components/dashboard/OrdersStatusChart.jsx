// src/components/dashboard/OrdersStatusChart.jsx

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { FiPieChart, FiInfo } from 'react-icons/fi';
import useAnimatedCounter from '../../hooks/useAnimatedCounter';
import StatusBreakdownItem from './StatusBreakdownItem';

const COLORS = ['#10b981', '#f59e0b', '#ef4444']; // success, warning, danger

const EmptyStatusChart = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className="bg-surface-light dark:bg-surface-dark p-6 rounded-2xl shadow-xl border border-border-light dark:border-border-dark h-full flex flex-col items-center justify-center"
    >
      <div className="relative mb-4">
        <div className="absolute inset-0 bg-primary/10 rounded-full blur-xl"></div>
        <div className="relative bg-gradient-to-br from-primary/20 to-primary/5 p-5 rounded-full border border-primary/20">
          <FiPieChart className="text-4xl text-primary/60" />
        </div>
      </div>
      <h3 className="font-semibold text-text-light dark:text-text-dark mb-2">Resumen de Estados</h3>
      <div className="flex items-center gap-2 text-sm text-text-muted-light dark:text-text-muted-dark">
        <FiInfo className="text-primary/60" />
        <span className="text-center">Crea órdenes para ver el resumen de estados</span>
      </div>
    </motion.div>
  );
};

const OrdersStatusChart = ({ data = [] }) => {
  // Verificar si hay datos válidos
  if (!data || data.length === 0) {
    return <EmptyStatusChart />;
  }

  // Asegurar que los valores sean números
  const normalizedData = data.map(entry => ({
    ...entry,
    value: Number(entry.value) || 0
  }));

  const total = normalizedData.reduce((sum, entry) => sum + entry.value, 0);
  const { ref, displayValue } = useAnimatedCounter(total);

  // Si el total es 0, mostrar estado vacío
  if (total === 0) {
    return <EmptyStatusChart />;
  }

  // Filtrar solo los estados con valor > 0 para el gráfico
  const chartData = normalizedData.filter(entry => entry.value > 0);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-surface-light dark:bg-surface-dark p-5 rounded-2xl shadow-xl border border-border-light dark:border-border-dark overflow-hidden"
    >
      <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-4">
        {/* Gráfico de Donut - Tamaño reducido para que no se salga */}
        <div className="relative w-36 h-36 flex-shrink-0" style={{ minWidth: 144, minHeight: 144, maxWidth: 144, maxHeight: 144 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius="70%"
                outerRadius="95%"
                paddingAngle={chartData.length > 1 ? 3 : 0}
                dataKey="value"
                cornerRadius={8}
                isAnimationActive={true}
                animationDuration={1500}
                startAngle={90}
                endAngle={-270}
              >
                {chartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={COLORS[normalizedData.findIndex(d => d.name === entry.name) % COLORS.length]} 
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div ref={ref} className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-4xl font-bold text-text-light dark:text-text-dark mb-0.5">{displayValue}</span>
            <span className="text-xs font-medium text-text-muted-light dark:text-text-muted-dark">Órdenes</span>
          </div>
        </div>

        {/* Desglose de Estados */}
        <div className="w-full flex-1 min-w-0">
          <h3 className="text-lg font-bold text-text-light dark:text-text-dark mb-4 text-center lg:text-left">
            Resumen de Estados
          </h3>
          <div className="space-y-3">
            {normalizedData.map((entry, index) => {
              const percentage = total > 0 ? Number(((entry.value / total) * 100).toFixed(1)) : 0;
              return (
                <StatusBreakdownItem
                  key={entry.name}
                  color={COLORS[index % COLORS.length]}
                  name={entry.name}
                  value={entry.value}
                  percentage={percentage}
                />
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default OrdersStatusChart;

