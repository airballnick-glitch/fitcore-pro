import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, unit, change, trend, icon }) => {
  return (
    <div className="bg-surface p-4 rounded-2xl border border-slate-800 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start mb-2">
        <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">{label}</span>
        {icon && <span className="text-primary/80">{icon}</span>}
      </div>
      <div className="flex items-baseline space-x-1">
        <span className="text-2xl font-bold text-white">{value}</span>
        <span className="text-sm text-slate-500">{unit}</span>
      </div>
      {change && (
        <div className={`text-xs mt-2 font-medium ${
          trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-slate-400'
        }`}>
          {change}
        </div>
      )}
    </div>
  );
};

export default MetricCard;
