import { lazy, memo, startTransition, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { ExpenseSheet } from '@/components/ExpenseSheet';
import { MonthCloseSheet } from '@/components/MonthCloseSheet';
import { ScreenReadyContext } from '@/components/ui/Screen';
import { getTabIndex, TabBar, type TabKey } from '@/components/ui/TabBar';
import type { Category, Settings as SettingsRecord, Tx } from '@/db/db';
import { syncAutoSavings } from '@/db/balanceActions';
import { seedCategoriesIfEmpty } from '@/db/repo';
import { hydrateExchangeRates, refreshExchangeRatesOnline } from '@/lib/exchangeRates';
import { Onboarding } from '@/screens/Onboarding';
import { Today } from '@/screens/Today';
import { I18nProvider } from '@/state/I18nContext';
import { EMPTY_CATEGORIES, useApplyTheme, useCategoryRecords, usePendingClose, useSavingsBalance, useSettings, useToday } from '@/state/hooks';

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

type Navigation = {
  shown: TabKey;
  requested: TabKey;
  movingTo: TabKey | null;
};

function Workspace({ settings }: { settings: SettingsRecord }) {
  const today = useToday();
  const [navigation, setNavigation] = useState<Navigation>({
    shown: 'today', requested: 'today', movingTo: null,
  });
  const [expense, setExpense] = useState<{ key: number; open: boolean; editing: Tx | null } | null>(null);
  const categories = useCategoryRecords();
  const savings = useSavingsBalance();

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
  const navigate = useCallback((requested: TabKey) => {
    startTransition(() => {
      setNavigation((current) => current.requested === requested ? current : { ...current, requested });
    });
  }, []);
  const openHistory = useCallback(() => navigate('history'), [navigate]);

  const startPageTransition = useCallback((tab: TabKey) => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setNavigation((current) => {
      if (current.movingTo || current.shown === tab || current.requested !== tab) return current;
      return reducedMotion ? { ...current, shown: tab } : { ...current, movingTo: tab };
    });
  }, []);

  const finishPageTransition = useCallback((tab: TabKey) => {
    setNavigation((current) => current.movingTo === tab ? { ...current, shown: tab, movingTo: null } : current);
  }, []);

  const { shown, requested, movingTo } = navigation;
  // Finish the current slide before presenting the most recently requested tab.
  const next = movingTo ?? (requested !== shown ? requested : null);
  const tabs = next ? [shown, next] : [shown];
  const direction = next && getTabIndex(next) < getTabIndex(shown) ? 'back' : 'forward';

  return (
    <>
      <div className="app-layout">
        <TabBar active={requested} onChange={navigate} />
        <div className="app-stage" data-direction={direction}>
          {tabs.map((tab) => (
            <TabPage
              key={tab}
              tab={tab}
              phase={tab === shown ? (movingTo ? 'leaving' : 'shown') : movingTo ? 'entering' : 'preparing'}
              onReady={startPageTransition}
              onFinish={finishPageTransition}
            >
              <ActiveScreen
                tab={tab}
                settings={settings}
                today={today}
                categories={categories}
                savings={savings}
                onAddExpense={openNewExpense}
                onEditExpense={openEditExpense}
                onOpenHistory={openHistory}
              />
            </TabPage>
          ))}
        </div>
      </div>
      {expense && (
        <ExpenseSheet
          key={expense.key}
          open={expense.open}
          onClose={closeExpense}
          currency={settings.currency}
          categories={categories ?? EMPTY_CATEGORIES}
          editing={expense.editing}
        />
      )}
      <MonthReview today={today} currency={settings.currency} />
    </>
  );
}

function TabPage({ tab, phase, onReady, onFinish, children }: {
  tab: TabKey;
  phase: 'shown' | 'preparing' | 'entering' | 'leaving';
  onReady: (tab: TabKey) => void;
  onFinish: (tab: TabKey) => void;
  children: ReactNode;
}) {
  const ready = useCallback(() => onReady(tab), [onReady, tab]);

  return (
    <div
      className="app-view"
      data-phase={phase}
      inert={phase === 'preparing' || phase === 'leaving'}
      onAnimationEnd={(event) => {
        if (phase === 'entering' && event.target === event.currentTarget && event.animationName === 'page-enter') {
          onFinish(tab);
        }
      }}
    >
      <ScreenReadyContext.Provider value={ready}>
        <Suspense fallback={null}>{children}</Suspense>
      </ScreenReadyContext.Provider>
    </div>
  );
}

const ActiveScreen = memo(function ActiveScreen({ tab, settings, today, categories, savings, onAddExpense, onEditExpense, onOpenHistory }: {
  tab: TabKey;
  settings: SettingsRecord;
  today: string;
  categories: Category[] | undefined;
  savings: number | undefined;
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
          categories={categories}
          savings={savings}
          onAddExpense={onAddExpense}
          onEditExpense={onEditExpense}
          onOpenHistory={onOpenHistory}
        />
      );
    case 'history':
      return <History settings={settings} today={today} categories={categories} onEdit={onEditExpense} />;
    case 'stats':
      return <Stats settings={settings} today={today} categories={categories} />;
    case 'settings':
      return <Settings settings={settings} today={today} categories={categories} savings={savings} />;
  }
});

const MonthReview = memo(function MonthReview({ today, currency }: { today: string; currency: string }) {
  const pending = usePendingClose(today);
  const [last, setLast] = useState(pending);
  if (pending && last !== pending) setLast(pending);
  return last && <MonthCloseSheet open={Boolean(pending)} pending={pending ?? last} currency={currency} />;
});
