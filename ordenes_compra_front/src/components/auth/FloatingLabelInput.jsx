// src/components/auth/FloatingLabelInput.jsx
import React from 'react';

const FloatingLabelInput = ({ name, type, label, icon, required = true }) => {
  const inputId = name;

  return (
    <div className="relative">
      <input
        id={inputId}
        name={name}
        type={type}
        required={required}
        className="block w-full px-4 py-3 pl-12 text-base text-text-light dark:text-text-dark bg-transparent border-2 border-border-light dark:border-border-dark rounded-xl appearance-none focus:outline-none focus:ring-0 focus:border-primary peer transition"
        placeholder=" "
      />
      <label
        htmlFor={inputId}
        className="absolute text-base text-text-muted-light dark:text-text-muted-dark duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-background-light dark:bg-background-dark px-2 peer-focus:px-2 peer-focus:text-primary peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 left-10"
      >
        {label}
      </label>
      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark peer-focus:text-primary transition-colors">
        {icon}
      </div>
    </div>
  );
};

export default FloatingLabelInput;

