import { haptic } from '@/lib/haptics';
import { useTranslation } from '@/state/I18nContext';
import { BrandMark } from './BrandMark';
import { ChartIcon, GearIcon, ListIcon, WalletIcon } from './icons';

export type TabKey = 'today' | 'history' | 'stats' | 'settings';

const tabs = [
  { key: 'today', labelKey: 'tab.today', Icon: WalletIcon },
  { key: 'history', labelKey: 'tab.history', Icon: ListIcon },
  { key: 'stats', labelKey: 'tab.stats', Icon: ChartIcon },
  { key: 'settings', labelKey: 'tab.settings', Icon: GearIcon },
] as const;

export function getTabIndex(key: TabKey): number {
  return tabs.findIndex((tab) => tab.key === key);
}

type Props = {
  active: TabKey;
  onChange: (key: TabKey) => void;
};

export function TabBar({ active, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <nav className="app-nav" aria-label={t('app.name')}>
      <div className="app-brand">
        {active !== 'today' && <BrandMark />}
      </div>
      <div className="app-nav-items">
        {tabs.map(({ key, labelKey, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              if (key === active) return;
              onChange(key);
              haptic('light');
            }}
            className="app-nav-button pressable"
            aria-current={key === active ? 'page' : undefined}
          >
            <Icon size={21} />
            <span>{t(labelKey)}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
