import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import { updateSettings } from '@/db/repo';
import { useTranslation } from '@/state/I18nContext';

export const ScreenReadyContext = createContext<(() => void) | null>(null);

type Props = {
  title: string;
  children: ReactNode;
  showLocaleSwitcher?: boolean;
  subtitle?: ReactNode;
  ready?: boolean;
};

export function Screen({ title, children, showLocaleSwitcher, subtitle, ready = true }: Props) {
  const { locale } = useTranslation();
  const onReady = useContext(ScreenReadyContext);
  useLayoutEffect(() => {
    if (ready) onReady?.();
  }, [ready, onReady]);

  return (
    <main className="screen scroll-y" key={title}>
      <div className="screen-content">
        <header className="screen-header">
          <div className="min-w-0">
            <h1 className="screen-title">{title}</h1>
            {subtitle && <p className="screen-subtitle">{subtitle}</p>}
          </div>
          {showLocaleSwitcher && (
            <LocaleSwitcher
              className="shrink-0"
              value={locale}
              onChange={(next) => void updateSettings({ locale: next })}
            />
          )}
        </header>
        {children}
      </div>
    </main>
  );
}
