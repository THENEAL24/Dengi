import { lazy, memo, Suspense, useCallback, useEffect, useState } from 'react';
import { ExpenseSheet } from '@/components/ExpenseSheet';
import { MonthCloseSheet } from '@/components/MonthCloseSheet';
import { Screen } from '@/components/ui/Screen';
import { TabBar, type TabKey } from '@/components/ui/TabBar';
import type { Settings as SettingsRecord, Tx } from '@/db/db';
import { syncAutoSavings } from '@/db/balanceActions';
import { seedCategoriesIfEmpty } from '@/db/repo';
import { hydrateExchangeRates, refreshExchangeRatesOnline } from '@/lib/exchangeRates';
import { Onboarding } from '@/screens/Onboarding';
import { Today } from '@/screens/Today';
import { I18nProvider, useTranslation } from '@/state/I18nContext';
import { useApplyTheme, useCategories, usePendingClose, useSettings, useToday } from '@/state/hooks';

const History = lazy(() => import('@/screens/History').then(({ History }) => ({ default: History })));
const Stats = lazy(() => import('@/screens/Stats').then(({ Stats }) => ({ default: Stats })));
const Settings = lazy(() => import('@/screens/Settings').then(({ Settings }) => ({ default: Settings })));

export function App() {
  const settingsQuery = useSettings();
  const settings = settingsQuery?.value;
  useApplyTheme(settings?.theme);

  useEffect(() => {
    void seedCategoriesIfEmpty();
    const syncRates = () => {
      if (navigator.onLine) void refreshExchangeRatesOnline();
    };
    void hydrateExchangeRates().finally(syncRates);
    window.addEventListener('online', syncRates);
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncRates();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', syncRates);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (settingsQuery === undefined) return null;
  return (
    <I18nProvider locale={settings?.locale}>
      {settings?.onboarded ? <Workspace settings={settings} /> : <Onboarding />}
    </I18nProvider>
  );
}

function Workspace({ settings }: { settings: SettingsRecord }) {
  const today = useToday();
  const [tab, setTab] = useState<TabKey>('today');
  const [expense, setExpense] = useState<{ key: number; open: boolean; editing: Tx | null } | null>(null);
  const categories = useCategories();

  useEffect(() => {
    void syncAutoSavings(today);
  }, [today]);

  const openNewExpense = useCallback(() => {
    setExpense((previous) => ({ key: (previous?.key ?? 0) + 1, open: true, editing: null }));
  }, []);
  const openEditExpense = useCallback((tx: Tx) => {
    setExpense((previous) => ({ key: (previous?.key ?? 0) + 1, open: true, editing: tx }));
  }, []);
  const closeExpense = useCallback(() => {
    setExpense((previous) => previous && { ...previous, open: false });
  }, []);
  const openHistory = useCallback(() => setTab('history'), []);

  return (
    <>
      <div className="app-layout">
        <TabBar active={tab} onChange={setTab} />
        <ActiveScreen
          key={tab}
          tab={tab}
          settings={settings}
          today={today}
          onAddExpense={openNewExpense}
          onEditExpense={openEditExpense}
          onOpenHistory={openHistory}
        />
      </div>
      {expense && (
        <ExpenseSheet
          key={expense.key}
          open={expense.open}
          onClose={closeExpense}
          currency={settings.currency}
          categories={categories}
          editing={expense.editing}
        />
      )}
      <MonthReview today={today} currency={settings.currency} />
    </>
  );
}

const ActiveScreen = memo(function ActiveScreen({ tab, settings, today, onAddExpense, onEditExpense, onOpenHistory }: {
  tab: TabKey;
  settings: SettingsRecord;
  today: string;
  onAddExpense: () => void;
  onEditExpense: (tx: Tx) => void;
  onOpenHistory: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="app-view">
      <Suspense fallback={<Screen title={t(`tab.${tab}`)} subtitle={<span role="status">{t('common.wait')}</span>}>{null}</Screen>}>
        {tab === 'today' && (
          <Today
            settings={settings}
            today={today}
            onAddExpense={onAddExpense}
            onEditExpense={onEditExpense}
            onOpenHistory={onOpenHistory}
          />
        )}
        {tab === 'history' && <History settings={settings} today={today} onEdit={onEditExpense} />}
        {tab === 'stats' && <Stats settings={settings} today={today} />}
        {tab === 'settings' && <Settings settings={settings} today={today} />}
      </Suspense>
    </div>
  );
});

const MonthReview = memo(function MonthReview({ today, currency }: { today: string; currency: string }) {
  const pending = usePendingClose(today);
  const [last, setLast] = useState(pending);
  if (pending && last !== pending) setLast(pending);
  return last && <MonthCloseSheet open={Boolean(pending)} pending={pending ?? last} currency={currency} />;
});
