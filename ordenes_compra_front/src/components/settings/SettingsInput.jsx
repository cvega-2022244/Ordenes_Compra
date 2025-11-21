// src/components/settings/SettingsInput.jsx
import React from 'react';

const SettingsInput = ({ label, name, type, value, icon }) => {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold text-text-muted-light dark:text-text-muted-dark mb-2">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted-light dark:text-text-muted-dark">
            {icon}
        </span>
        <input
          id={name}
          name={name}
          type={type}
          defaultValue={value}
          className="w-full pl-12 pr-4 py-3 bg-background-light dark:bg-background-dark border-2 border-border-light dark:border-border-dark rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
        />
      </div>
    </div>
  );
};

export default SettingsInput;

