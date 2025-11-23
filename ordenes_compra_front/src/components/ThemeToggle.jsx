// src/components/ThemeToggle.jsx
import React from 'react';
import { FiSun, FiMoon } from 'react-icons/fi';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="w-14 h-8 rounded-full p-1 flex items-center transition-colors duration-300
                 bg-slate-200 dark:bg-slate-700 relative"
    >
      <motion.div
        animate={{
          x: theme === 'light' ? 0 : 24,
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="absolute w-6 h-6 rounded-full bg-white dark:bg-slate-600 shadow-md flex items-center justify-center"
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={theme}
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ duration: 0.2 }}
          >
            {theme === 'light' ? <FiSun className="text-yellow-500 text-sm" /> : <FiMoon className="text-slate-300 text-sm" />}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </button>
  );
};

export default ThemeToggle;

