import { lazy, memo, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ExpenseSheet } from '@/components/ExpenseSheet';
import { MonthCloseSheet } from '@/components/MonthCloseSheet';
import { Screen } from '@/components/ui/Screen';
import { getTabIndex, TabBar, type TabKey } from '@/components/ui/TabBar';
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

type PageTransition = {
  current: TabKey;
  previous: TabKey | null;
  direction: 'forward' | 'back';
  id: number;
};

function Workspace({ settings }: { settings: SettingsRecord }) {
  const { t } = useTranslation();
  const today = useToday();
  const [selectedTab, setSelectedTab] = useState<TabKey>('today');
  const [page, setPage] = useState<PageTransition>({
    current: 'today', previous: null, direction: 'forward', id: 0,
  });
  const shownTab = useRef(page.current);
  const [expense, setExpense] = useState<{ key: number; open: boolean; editing: Tx | null } | null>(null);
  const categories = useCategories();

  useLayoutEffect(() => {
    shownTab.current = page.current;
  }, [page.current]);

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
  const navigate = useCallback((next: TabKey) => {
    const from = shownTab.current;
    setSelectedTab(next);
    startTransition(() => {
      setPage((current) => current.current === next ? current : {
        current: next,
        previous: from === next ? null : from,
        direction: getTabIndex(next) > getTabIndex(from) ? 'forward' : 'back',
        id: current.id + 1,
      });
    });
  }, []);
  const openHistory = useCallback(() => navigate('history'), [navigate]);
  const visibleTabs = page.previous ? [page.previous, page.current] : [page.current];

  return (
    <>
      <div className="app-layout">
        <TabBar active={selectedTab} onChange={navigate} />
        <div className="app-stage" data-direction={page.direction}>
          <Suspense fallback={<Screen title={t(`tab.${selectedTab}`)} subtitle={<span role="status">{t('common.wait')}</span>}>{null}</Screen>}>
            {visibleTabs.map((tab) => {
              const leaving = tab === page.previous;
              return (
                <div
                  key={tab}
                  className="app-view"
                  data-phase={page.previous ? (leaving ? 'leaving' : 'entering') : undefined}
                  inert={leaving}
                  onAnimationEnd={leaving ? (event) => {
                    if (event.target !== event.currentTarget || event.animationName !== 'page-leave') return;
                    setPage((current) => current.id === page.id ? { ...current, previous: null } : current);
                  } : undefined}
                >
                  <ActiveScreen
                    tab={tab}
                    settings={settings}
                    today={today}
                    onAddExpense={openNewExpense}
                    onEditExpense={openEditExpense}
                    onOpenHistory={openHistory}
                  />
                </div>
              );
            })}
          </Suspense>
        </div>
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
  switch (tab) {
    case 'today':
      return (
        <Today
          settings={settings}
          today={today}
          onAddExpense={onAddExpense}
          onEditExpense={onEditExpense}
          onOpenHistory={onOpenHistory}
        />
      );
    case 'history':
      return <History settings={settings} today={today} onEdit={onEditExpense} />;
    case 'stats':
      return <Stats settings={settings} today={today} />;
    case 'settings':
      return <Settings settings={settings} today={today} />;
  }
});

const MonthReview = memo(function MonthReview({ today, currency }: { today: string; currency: string }) {
  const pending = usePendingClose(today);
  const [last, setLast] = useState(pending);
  if (pending && last !== pending) setLast(pending);
  return last && <MonthCloseSheet open={Boolean(pending)} pending={pending ?? last} currency={currency} />;
});
