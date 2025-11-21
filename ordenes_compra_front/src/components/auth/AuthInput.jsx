// src/components/auth/AuthInput.jsx
import React from 'react';

const AuthInput = ({ name, type, placeholder, icon, required = true }) => {
  return (
    <div>
      <label className="text-sm font-medium text-text-muted-light dark:text-text-muted-dark capitalize">{name.replace('_', ' ')}</label>
      <div className="relative mt-1">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark">{icon}</span>
        <input
          name={name}
          type={type}
          required={required}
          className="w-full pl-10 pr-4 py-2 bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-lg focus:ring-2 focus:ring-primary/50 transition text-text-light dark:text-text-dark placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark"
          placeholder={placeholder}
        />
      </div>
    </div>
  );
};

export default AuthInput;

