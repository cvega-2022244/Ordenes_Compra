// src/context/ThemeContext.jsx

import React, { createContext, useState, useEffect, useContext } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {

  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {

    const root = window.document.documentElement; // El elemento <html>

    

    // --- ¡LA CORRECCIÓN CLAVE! ---

    // Aplicamos la clase 'dark' también al <body> para que los portales (como el DatePicker) la hereden.

    document.body.classList.toggle('dark', theme === 'dark');

    

    root.classList.remove('light', 'dark');

    root.classList.add(theme);

    

    localStorage.setItem('theme', theme);

  }, [theme]);

  const toggleTheme = () => {

    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));

  };

  return (

    <ThemeContext.Provider value={{ theme, toggleTheme }}>

      {children}

    </ThemeContext.Provider>

  );

};

export const useTheme = () => useContext(ThemeContext);

