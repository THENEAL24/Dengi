import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

type Props<T extends string> = {
  options: Array<{ value: T; label: string; ariaLabel?: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  label?: string;
  disabled?: boolean;
};

export function Segmented<T extends string>({ options, value, onChange, className, label, disabled }: Props<T>) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div
      className={cn('segmented', className)}
      style={{ '--segment-count': options.length, '--segment-index': Math.max(0, index) } as CSSProperties}
      role="group"
      aria-label={label}
    >
      {index >= 0 && <span className="segmented-indicator" aria-hidden="true" />}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={option.value === value}
          aria-label={option.ariaLabel}
          onClick={() => {
            if (option.value === value) return;
            onChange(option.value);
            haptic('light');
          }}
          className="text-[13px] font-semibold"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
