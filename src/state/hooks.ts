import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Category, type MonthRecord, type Settings, type Theme } from '@/db/db';
import { findPendingClose } from '@/db/monthActions';
import { listCategories, savingsTotal } from '@/db/repo';
import { computeMonth, type MonthMath } from '@/lib/budget';
import { todayIso, type MonthId } from '@/lib/date';

/** undefined — ещё грузим; { value: undefined } — записи нет */
export function useSettings(): { value: Settings | undefined } | undefined {
  return useLiveQuery(async () => ({ value: await db.settings.get(1) }), []);
}

export const EMPTY_CATEGORIES: Category[] = [];

export function useCategoryRecords() {
  return useLiveQuery(listCategories, []);
}

export function useCategories() {
  return useCategoryRecords() ?? EMPTY_CATEGORIES;
}

export function useSavingsBalance() {
  return useLiveQuery(savingsTotal, []);
}

export function useSavingsTotal() {
  return useSavingsBalance() ?? 0;
}

/** Дата обновляется при возврате в приложение — PWA часто висит открытой сутками. */
export function useToday(): string {
  const [today, setToday] = useState(todayIso);

  useEffect(() => {
    const sync = () => setToday(todayIso());
    const interval = window.setInterval(sync, 60_000);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  return today;
}

export type MonthView = {
  monthId: MonthId;
  month: MonthRecord | undefined;
  math: MonthMath | null;
  spentTodayMinor: number;
};

export function useMonthView(monthId: MonthId, today: string): MonthView | undefined {
  return useLiveQuery(async () => {
    return db.transaction('r', db.months, db.settings, db.tx, async () => {
      const [month, settings] = await Promise.all([db.months.get(monthId), db.settings.get(1)]);
      if (!month) return { monthId, month, math: null, spentTodayMinor: 0 };

      const items = await db.tx.where('monthId').equals(monthId).toArray();
      let spentMinor = 0;
      let spentTodayMinor = 0;
      for (const tx of items) {
        spentMinor += tx.amountMinor;
        if (tx.date === today) spentTodayMinor += tx.amountMinor;
      }
      return {
        monthId,
        month,
        math: computeMonth(month, spentMinor, today, { dailyAccrualMinor: settings?.dailyAccrualMinor }),
        spentTodayMinor,
      };
    });
  }, [monthId, today]);
}

/** Месяц, который пора закрыть: пока он есть, приложение показывает обязательный диалог. */
export function usePendingClose(today: string) {
  return useLiveQuery(() => findPendingClose(today), [today]);
}

export function useMonthIds() {
  return useLiveQuery(async () => {
    const months = await db.months.toArray();
    return months.map((month) => month.id).sort((a, b) => (a < b ? 1 : -1));
  }, []);
}

/** Тема пишется в localStorage, чтобы index.html мог применить её до первой краски. */
export function useApplyTheme(theme: Theme | undefined) {
  useEffect(() => {
    if (!theme) return;
    localStorage.setItem('dengi:theme', theme);

    const media = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && !media.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#100e19' : '#f5f1fb');
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}
