import React from 'react';
import { Card, CardContent } from './ui/card';
import { cn } from '@/lib/utils';
import { Info } from 'lucide-react';

type MetricCardProps = {
  label: string;
  value: string;
  tone?: 'default' | 'accent' | 'muted';
  tooltip?: string;
};

export default function MetricCard({ label, value, tone = 'default', tooltip }: MetricCardProps) {
  const displayValue = value.includes('_') ? value.replace(/_/g, ' ') : value;
  const isLongValue = displayValue.length > 18;

  return (
    <Card 
      className={cn(
        "relative overflow-visible backdrop-blur-md border border-white/20 dark:border-slate-800/20",
        tone === 'default' && "bg-white/65 dark:bg-slate-900/65 card-glow-blue text-slate-900 dark:text-white",
        tone === 'accent' && "bg-teal-500/10 dark:bg-teal-500/5 card-glow-green text-teal-900 dark:text-teal-300 border-teal-500/20",
        tone === 'muted' && "bg-amber-500/10 dark:bg-amber-500/5 card-glow-gold text-amber-900 dark:text-amber-300 border-amber-500/20"
      )}
    >
      <CardContent className="p-6 flex flex-col gap-2 relative">
        <div className="flex items-center gap-1.5 z-10 group">
          <span className="text-[11px] sm:text-xs uppercase tracking-widest opacity-80 font-semibold">{label}</span>
          {tooltip && (
            <div className="relative flex items-center">
              <Info className="w-3.5 h-3.5 opacity-60 hover:opacity-100 transition-opacity cursor-help" />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-foreground text-background text-xs rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none z-50 text-center leading-relaxed">
                {tooltip}
                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-foreground"></div>
              </div>
            </div>
          )}
        </div>
        <span
          className={cn(
            'font-heading font-bold tracking-tight leading-tight',
            isLongValue ? 'text-xl sm:text-2xl break-words' : 'text-2xl sm:text-3xl'
          )}
        >
          {displayValue}
        </span>
      </CardContent>
    </Card>
  );
}
