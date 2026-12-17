import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import { updateSettings } from '@/db/repo';
import { useTranslation } from '@/state/I18nContext';

type Props = {
  title: string;
  children: ReactNode;
  showLocaleSwitcher?: boolean;
  subtitle?: ReactNode;
};

export function Screen({ title, children, showLocaleSwitcher, subtitle }: Props) {
  const { locale } = useTranslation();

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
