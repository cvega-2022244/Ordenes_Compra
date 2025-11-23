// src/components/dashboard/StatCard.jsx
import React from 'react';
import { motion } from 'framer-motion';

const StatCard = ({ icon, title, value, change }) => {
  return (
    <div className="relative bg-surface-light dark:bg-surface-dark p-6 rounded-2xl shadow-xl border border-border-light dark:border-border-dark overflow-hidden group">
      {/* Borde con gradiente que se anima en hover */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/0 via-primary to-primary/0 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out"></div>
      
      <div className="flex justify-between items-center">
        <div className="flex flex-col">
          <p className="text-sm font-medium text-text-muted-light dark:text-text-muted-dark">{title}</p>
          <p className="text-3xl font-bold text-text-light dark:text-text-dark mt-1">{value}</p>
        </div>
        <div className="text-primary text-3xl opacity-70">{icon}</div>
      </div>
    </div>
  );
};

export default StatCard;
