import type { Locale } from '@/lib/i18n/locale';
import { useTranslation } from '@/state/I18nContext';
import { Segmented } from './Segmented';

type Props = {
  value: Locale;
  onChange: (locale: Locale) => void;
  className?: string;
};

export function LocaleSwitcher({ value, onChange, className }: Props) {
  const { t } = useTranslation(value);
  return (
    <Segmented
      options={[
        { value: 'ru', label: 'RU', ariaLabel: t('language.switchToRu') },
        { value: 'en', label: 'EN', ariaLabel: t('language.switchToEn') },
      ]}
      className={className ? `min-w-[91px] ${className}` : 'min-w-[91px]'}
      label={t('language.label')}
      value={value}
      onChange={onChange}
    />
  );
}
