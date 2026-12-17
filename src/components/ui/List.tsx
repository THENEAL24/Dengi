import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { ChevronRightIcon } from './icons';

type ListProps = {
  children: ReactNode;
  header?: string;
  footer?: ReactNode;
  className?: string;
};

export function List({ children, header, footer, className }: ListProps) {
  return (
    <section className={cn('px-[var(--page-gutter)]', className)}>
      {header && (
        <h3 className="px-2 pt-5 pb-2.5 text-[12px] font-bold tracking-wider text-[var(--label-secondary)] uppercase">
          {header}
        </h3>
      )}
      <div className="glass overflow-hidden rounded-[var(--radius-card)]">{children}</div>
      {footer && (
        <p className="px-3 pt-2 text-[13px] leading-snug text-[var(--label-secondary)]">{footer}</p>
      )}
    </section>
  );
}

type RowProps = {
  label: ReactNode;
  value?: ReactNode;
  icon?: ReactNode;
  iconColor?: string;
  onClick?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  last?: boolean;
};

export function ListRow({
  label,
  value,
  icon,
  iconColor,
  onClick,
  chevron,
  destructive,
  last,
}: RowProps) {
  const Row = onClick ? 'button' : 'div';
  return (
    <Row
      type={onClick ? 'button' : undefined}
      onClick={
        onClick
          ? () => {
              haptic('light');
              onClick();
            }
          : undefined
      }
      className={cn(
        'flex min-h-[54px] w-full items-center gap-3 px-4 py-2.5 text-left',
        !last && 'hairline-b',
        onClick && 'row-interactive transition-colors active:bg-[var(--fill-tertiary)]',
        destructive && 'text-[var(--negative)]',
      )}
    >
      {icon && (
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-[9px]"
          style={{
            backgroundColor: `color-mix(in srgb, ${iconColor ?? 'var(--link)'} 18%, var(--surface))`,
            color: 'var(--link)',
          }}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 text-[15px] leading-snug">{label}</span>
      {value !== undefined && (
        <span className="money max-w-[43%] shrink-0 text-right text-[15px] text-[var(--label-secondary)]">{value}</span>
      )}
      {chevron && <ChevronRightIcon size={18} className="shrink-0 text-[var(--label-tertiary)]" />}
    </Row>
  );
}
