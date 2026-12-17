import { cn } from '@/lib/cn';
import { currencyDecimals } from '@/lib/currencies';
import { haptic } from '@/lib/haptics';
import { applyKeypadInput, type KeypadKey } from '@/lib/keypad';
import { useTranslation } from '@/state/I18nContext';
import { BackspaceIcon } from './ui/icons';

type Props = {
  value: string;
  onChange: (next: string) => void;
  currency?: string;
  className?: string;
  disabled?: boolean;
};

const baseKeys: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export function Keypad({ value, onChange, currency = 'RUB', className, disabled }: Props) {
  const { t, locale } = useTranslation();
  const fractionDigits = currencyDecimals(currency);
  const keys = fractionDigits === 2 ? baseKeys : baseKeys.map((key) => (key === '.' ? 'spacer' : key));

  return (
    <div className={cn('grid grid-cols-3 gap-1.5', className)}>
      {keys.map((key, index) => {
        if (key === 'spacer') {
          return <span key={`spacer-${index}`} aria-hidden />;
        }
        const keypadKey = key as KeypadKey;
        return (
          <button
            key={keypadKey}
            type="button"
            disabled={disabled}
            onClick={() => {
              haptic('light');
              onChange(applyKeypadInput(value, keypadKey, fractionDigits));
            }}
            onContextMenu={(event) => event.preventDefault()}
            className={cn(
              'keypad-key money pressable flex items-center justify-center rounded-[var(--radius-control)] text-[24px] font-semibold',
              keypadKey === 'back' && 'text-[var(--label-secondary)]',
            )}
            aria-label={
              keypadKey === 'back'
                ? t('keypad.deleteAria')
                : keypadKey === '.'
                  ? t('keypad.decimalAria')
                  : keypadKey
            }
          >
            {keypadKey === 'back' ? <BackspaceIcon size={26} /> : keypadKey === '.' && locale === 'ru' ? ',' : keypadKey}
          </button>
        );
      })}
    </div>
  );
}
