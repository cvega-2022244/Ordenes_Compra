// src/components/dashboard/RecentOrders.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { FiCheckCircle, FiAlertCircle } from 'react-icons/fi';

const recentOrders = [
  { id: 'OC-001', provider: 'Proveedor A', status: 'Aprobado' },
  { id: 'OC-002', provider: 'Proveedor B', status: 'Pendiente' },
];

const RecentOrders = () => {
  return (
    <div className="space-y-3">
      {recentOrders.map((order, index) => (
        <motion.div
          key={order.id}
          className="flex justify-between items-center p-4 rounded-xl bg-background-light dark:bg-slate-900/50 hover:bg-slate-200 dark:hover:bg-slate-700/50 transition-colors"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: index * 0.1 }}
        >
          <div className="flex items-center gap-4">
            {order.status === 'Aprobado' 
              ? <FiCheckCircle className="text-success"/> 
              : <FiAlertCircle className="text-warning"/>
            }
            <div>
              <p className="font-semibold text-primary">{order.id}</p>
              <p className="text-xs text-text-muted-light dark:text-text-muted-dark">{order.provider}</p>
            </div>
          </div>
          <span className={`text-xs font-bold ${order.status === 'Aprobado' ? 'text-success' : 'text-warning'}`}>
            {order.status}
          </span>
        </motion.div>
      ))}
    </div>
  );
};

export default RecentOrders;

