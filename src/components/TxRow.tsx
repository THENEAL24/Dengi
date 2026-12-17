import type { Category, Tx } from '@/db/db';
import { cn } from '@/lib/cn';
import { timeOf } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { useTranslation } from '@/state/I18nContext';

type Props = {
  tx: Tx;
  category?: Category;
  currency: string;
  onClick?: () => void;
  last?: boolean;
  /** Показать дату вместо времени — нужно в списке «последних трат» */
  showDate?: boolean;
};

export function TxRow({ tx, category, currency, onClick, last, showDate }: Props) {
  const { t } = useTranslation();
  const title = category?.name ?? tx.note ?? t('expense.defaultTitle');
  const subtitle = category && tx.note ? tx.note : showDate ? undefined : timeOf(tx.createdAt);

  const Row = onClick ? 'button' : 'div';
  return (
    <Row
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex min-h-[58px] w-full items-center gap-3 px-4 py-2.5 text-left',
        !last && 'hairline-b',
        onClick && 'row-interactive transition-colors active:bg-[var(--fill-tertiary)]',
      )}
    >
      <span
        className="grid size-9 shrink-0 place-items-center rounded-[11px] text-[16px]"
        style={{
          backgroundColor: category ? `color-mix(in srgb, ${category.color} 22%, transparent)` : 'var(--fill-tertiary)',
        }}
      >
        {category?.emoji ?? '💸'}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-tight font-semibold">{title}</span>
        {subtitle && (
          <span className="mt-0.5 block truncate text-[12px] text-[var(--label-secondary)]">{subtitle}</span>
        )}
      </span>

      <span className="money shrink-0 text-[17px] font-semibold">
        {formatMoney(tx.amountMinor, currency)}
      </span>
    </Row>
  );
}
