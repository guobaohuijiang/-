
import React from 'react';

interface SettingsCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export const SettingsCard: React.FC<SettingsCardProps> = ({ title, icon, children }) => {
  return (
    <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 shadow-soft transition-transform duration-300 hover:transform hover:-translate-y-1 hover:shadow-soft-hover">
      <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <span className="text-brand-start">{icon}</span>
        {title}
      </h3>
      <div className="space-y-6">
        {children}
      </div>
    </div>
  );
};
