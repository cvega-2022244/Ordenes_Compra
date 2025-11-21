// src/components/dashboard/StatusBreakdownItem.jsx

import React from 'react';
import { motion } from 'framer-motion';
import useAnimatedCounter from '../../hooks/useAnimatedCounter';

const StatusBreakdownItem = ({ color, name, value, percentage }) => {
  const { displayValue } = useAnimatedCounter(value);

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="group"
    >
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-3">
          <div 
            className="w-3 h-3 rounded-full shadow-sm transition-transform group-hover:scale-125" 
            style={{ backgroundColor: color }}
          ></div>
          <span className="font-semibold text-sm text-text-light dark:text-text-dark">{name}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold text-text-light dark:text-text-dark">
            {displayValue}
          </span>
          <span className="text-xs font-medium text-text-muted-light dark:text-text-muted-dark">
            ({percentage}%)
          </span>
        </div>
      </div>
      <div className="w-full bg-background-light dark:bg-slate-700/50 rounded-full h-2 overflow-hidden">
        <motion.div
          className="h-2 rounded-full shadow-sm"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(percentage, 0)}%` }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />
      </div>
    </motion.div>
  );
};

export default StatusBreakdownItem;

