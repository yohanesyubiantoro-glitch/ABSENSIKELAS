import React, { ReactNode } from 'react';

interface StatCardProps {
  id?: string;
  title: string;
  value: number | string;
  icon: ReactNode;
  subtitle?: string;
  trendText?: string;
  colorTheme?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';
}

export const StatCard: React.FC<StatCardProps> = ({
  id,
  title,
  value,
  icon,
  subtitle,
  trendText,
  colorTheme = 'indigo',
}) => {
  const themeStyles = {
    indigo: {
      bg: 'bg-indigo-50/60',
      text: 'text-indigo-600',
      border: 'border-indigo-100',
    },
    emerald: {
      bg: 'bg-emerald-50/60',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
    },
    amber: {
      bg: 'bg-amber-50/60',
      text: 'text-amber-600',
      border: 'border-amber-100',
    },
    rose: {
      bg: 'bg-rose-50/60',
      text: 'text-rose-600',
      border: 'border-rose-100',
    },
    sky: {
      bg: 'bg-sky-50/60',
      text: 'text-sky-600',
      border: 'border-sky-100',
    },
    slate: {
      bg: 'bg-slate-100/60',
      text: 'text-slate-700',
      border: 'border-slate-200',
    },
  }[colorTheme];

  return (
    <div
      id={id}
      className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between"
    >
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h4 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">{value}</h4>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
        {trendText && (
          <span className="inline-block text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mt-2">
            {trendText}
          </span>
        )}
      </div>
      <div className={`p-3.5 rounded-2xl ${themeStyles.bg} ${themeStyles.text} ${themeStyles.border} border`}>
        {icon}
      </div>
    </div>
  );
};
