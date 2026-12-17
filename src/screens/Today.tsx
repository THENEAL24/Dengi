import { useMemo, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AmountSheet } from '@/components/AmountSheet';
import { BalanceSheet } from '@/components/BalanceSheet';
import { EntryDeleteSheet, type PendingEntryDeletion } from '@/components/EntryDeleteSheet';
import { SwipeRow } from '@/components/SwipeRow';
import { TxRow } from '@/components/TxRow';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { Screen } from '@/components/ui/Screen';
import {
  ArrowDownIcon, ArrowUpIcon, CalendarIcon, ChartIcon, ChevronRightIcon,
  ListIcon, PiggyIcon, PlusIcon, WalletIcon,
} from '@/components/ui/icons';
import { topUpAvailable } from '@/db/balanceActions';
import type { Category, Settings, Tx } from '@/db/db';
import { listRecentTx } from '@/db/repo';
import { effectiveAmountRounding } from '@/lib/currencies';
import { cn } from '@/lib/cn';
import { dateWithWeekday, monthIdOf } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { pluralDays } from '@/lib/plural';
import { useTranslation } from '@/state/I18nContext';
import { EMPTY_CATEGORIES, useMonthView } from '@/state/hooks';

type Props = {
  settings: Settings;
  today: string;
  categories: Category[] | undefined;
  savings: number | undefined;
  onAddExpense: () => void;
  onEditExpense: (tx: Tx) => void;
  onOpenHistory: () => void;
};

export function Today({ settings, today, categories, savings, onAddExpense, onEditExpense, onOpenHistory }: Props) {
  const { t } = useTranslation();
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingEntryDeletion | null>(null);
  const monthId = monthIdOf(today);
  const view = useMonthView(monthId, today);
  const recentQuery = useLiveQuery(() => listRecentTx(5), []);
  const recent = recentQuery ?? [];
  const categoryById = useMemo(() => new Map((categories ?? EMPTY_CATEGORIES).map((category) => [category.id, category])), [categories]);
  const ready = view?.monthId === monthId && recentQuery !== undefined && categories !== undefined && savings !== undefined;

  const math = view?.math;
  const currency = settings.currency;
  const spentToday = view?.spentTodayMinor ?? 0;
  const dailyNorm = math?.dailyRateMinor ?? 0;
  const overNorm = math != null && spentToday > dailyNorm;
  const ratio = dailyNorm > 0 ? Math.min(1, spentToday / dailyNorm) : Number(spentToday > 0);
  const balanceText = math
    ? formatMoney(math.balanceMinor, currency, { rounding: effectiveAmountRounding(currency, settings.amountRounding) })
    : '—';

  return (
    <Screen title={t('tab.today')} subtitle={dateWithWeekday(today)} ready={ready}>
      <div className="dashboard">
        <section className="balance-card" aria-label={t('app.available')}>
          <button type="button" className="balance-card-main pressable" onClick={() => setBalanceOpen(true)} disabled={!math}>
            <span className="balance-label">
              {t('app.available')}
              <span className="balance-open"><ChevronRightIcon size={20} /></span>
            </span>
            <span className="balance-value money block" data-negative={Boolean(math && math.balanceMinor < 0)}>
              {balanceText}
            </span>
          </button>

          {math && (
            <>
              <div className="budget-meter" aria-hidden="true">
                <div className="budget-meter-value" data-over={overNorm} style={{ transform: `scaleX(${ratio})` }} />
              </div>
              <div className="balance-meta">
                <span>{t('today.spentTodayInline', { amount: formatMoney(spentToday, currency) })}</span>
                {dailyNorm > 0 && <span>{t('today.normHint', { amount: formatMoney(dailyNorm, currency) })}</span>}
              </div>
            </>
          )}

          <div className="balance-actions">
            <Button className="balance-add" size="lg" onClick={onAddExpense}>
              <PlusIcon size={20} />
              {t('today.addExpenseBtn')}
            </Button>
            <Button className="balance-topup" size="lg" onClick={() => setTopUpOpen(true)}>
              <ArrowDownIcon size={19} />
              {t('today.topUp')}
            </Button>
          </div>
        </section>

        <div className="dashboard-metrics">
          <Metric
            icon={<WalletIcon size={17} />}
            label={t('today.spentToday')}
            value={formatMoney(spentToday, currency, { cents: false })}
            hint={math ? t('today.normHint', { amount: formatMoney(dailyNorm, currency) }) : undefined}
            warn={overNorm}
          />
          <Metric
            icon={<CalendarIcon size={17} />}
            label={t('today.safeDaily')}
            value={math ? formatMoney(Math.max(0, math.safeDailyMinor), currency) : '—'}
            hint={math ? t('today.daysLeft', { days: pluralDays(math.remainingDays) }) : undefined}
          />
          <Metric
            icon={<ChartIcon size={17} />}
            label={t('today.spentMonth')}
            value={math ? formatMoney(math.spentMinor, currency, { cents: false }) : '—'}
            hint={math ? t('today.ofAllowance', { amount: formatMoney(math.monthAllowanceMinor, currency, { cents: false }) }) : undefined}
          />
          <Metric
            icon={<PiggyIcon size={17} />}
            label={t('settings.savings')}
            value={formatMoney(savings ?? 0, currency, { cents: false })}
            hint={
              math?.dailySavingsMinor
                ? t('today.savingsAuto', { amount: formatMoney(math.dailySavingsMinor, currency, { cents: false }) })
                : math && math.openingBalanceMinor !== 0
                  ? t('today.carryOpening', { amount: formatMoney(math.openingBalanceMinor, currency, { cents: false }) })
                  : undefined
            }
            onClick={math ? () => setBalanceOpen(true) : undefined}
            positive
          />
        </div>

        <section className="dashboard-section">
          <header className="dashboard-section-header">
            <h2>{t('today.recentExpenses')}</h2>
            {recent.length > 0 && (
              <Button variant="plain" onClick={onOpenHistory}>
                {t('common.all')} <ChevronRightIcon size={16} />
              </Button>
            )}
          </header>

          {recent.length === 0 ? (
            <GlassCard className="flex items-center gap-3">
              <span className="metric-icon shrink-0"><ListIcon size={17} /></span>
              <p className="text-[14px] text-[var(--label-secondary)]">{t('today.noExpenses')}</p>
            </GlassCard>
          ) : (
            <GlassCard padded={false} className="overflow-hidden">
              {recent.map((tx, index) => (
                <SwipeRow
                  key={tx.id}
                  deleteLabel={t('common.delete')}
                  onDelete={() => {
                    if (tx.id !== undefined) {
                      setPendingDelete({ id: tx.id, kind: 'expense', amountMinor: tx.amountMinor, open: true });
                    }
                  }}
                >
                  <TxRow
                    tx={tx}
                    category={tx.categoryId ? categoryById.get(tx.categoryId) : undefined}
                    currency={currency}
                    last={index === recent.length - 1}
                    onClick={() => onEditExpense(tx)}
                  />
                </SwipeRow>
              ))}
            </GlassCard>
          )}
        </section>

        {math && (
          <div className="dashboard-highlights">
            <Highlight
              icon={<ArrowDownIcon size={17} />}
              label={t('today.topUpsMonth')}
              hint={t('today.topUpsExternal')}
              value={formatMoney(math.externalTopUpsMinor, currency, { cents: false })}
              tone="positive"
            />
            <Highlight
              icon={<ArrowUpIcon size={17} />}
              label={t('today.projectedEnd')}
              hint={t('today.ifNoSpend')}
              value={formatMoney(math.projectedEndMinor, currency)}
              tone={math.projectedEndMinor < 0 ? 'negative' : undefined}
            />
          </div>
        )}
      </div>

      <EntryDeleteSheet
        entry={pendingDelete}
        currency={currency}
        onClose={() => setPendingDelete((entry) => entry && { ...entry, open: false })}
      />

      {math && (
        <BalanceSheet
          open={balanceOpen}
          onClose={() => setBalanceOpen(false)}
          currency={currency}
          balanceMinor={math.balanceMinor}
          savingsMinor={savings ?? 0}
        />
      )}

      <AmountSheet
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        title={t('today.topUpTitle')}
        hint={t('today.topUpHint')}
        currency={currency}
        submitLabel={t('today.topUp')}
        onSubmit={async (minor) => {
          if (minor > 0) await topUpAvailable(minor);
        }}
      />
    </Screen>
  );
}

function Metric({ icon, label, value, hint, warn, positive, onClick }: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  warn?: boolean;
  positive?: boolean;
  onClick?: () => void;
}) {
  const content = (
    <GlassCard padded={false} className="dashboard-metric">
      <div className="flex items-center justify-between">
        <span className="metric-icon" data-variant={positive ? 'positive' : undefined}>{icon}</span>
        {onClick && <ChevronRightIcon size={16} className="text-[var(--label-tertiary)]" />}
      </div>
      <p className="metric-heading">{label}</p>
      <p className={cn('metric-value money', warn && 'text-[var(--ios-orange)]', positive && 'text-[var(--accent)]')}>
        {value}
      </p>
      {hint && <p className="metric-hint">{hint}</p>}
    </GlassCard>
  );
  return onClick ? <button type="button" className="pressable min-w-0 text-left" onClick={onClick}>{content}</button> : content;
}

function Highlight({ icon, label, hint, value, tone }: {
  icon: ReactNode;
  label: string;
  hint: string;
  value: string;
  tone?: 'positive' | 'negative';
}) {
  return (
    <GlassCard className="flex items-center gap-3">
      <span className="metric-icon shrink-0" data-variant={tone}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{label}</p>
        <p className="metric-hint">{hint}</p>
      </div>
      <p className={cn(
        'money max-w-[42%] text-right text-[19px] font-bold',
        tone === 'positive' && 'text-[var(--accent)]',
        tone === 'negative' && 'text-[var(--negative)]',
      )}>{value}</p>
    </GlassCard>
  );
}
