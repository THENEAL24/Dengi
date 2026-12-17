import { useRef, useState } from 'react';
import { AmountDisplay } from './AmountDisplay';
import { Keypad } from './Keypad';
import { Button } from './ui/Button';
import { Segmented } from './ui/Segmented';
import { Sheet } from './ui/Sheet';
import { translateMaybe } from '@/lib/i18n';
import { minorToKeypadDigits, keypadToMinor } from '@/lib/money';
import { useTranslation } from '@/state/I18nContext';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  hint?: string;
  currency: string;
  initialMinor?: number;
  signed?: boolean;
  submitLabel?: string;
  onSubmit: (minor: number) => void | Promise<void>;
};

export function AmountSheet({ open, onClose, title, ...entry }: Props) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title={title} busy={busy}>
      <AmountEntry {...entry} busy={busy} setBusy={setBusy} onClose={onClose} />
    </Sheet>
  );
}

function AmountEntry({
  hint, currency, initialMinor = 0, signed, submitLabel, onSubmit, onClose, busy, setBusy,
}: Omit<Props, 'open' | 'title'> & { busy: boolean; setBusy: (busy: boolean) => void }) {
  const { t, locale } = useTranslation();
  const [digits, setDigits] = useState(() => minorToKeypadDigits(initialMinor, currency));
  const [sign, setSign] = useState<'positive' | 'negative'>(initialMinor < 0 ? 'negative' : 'positive');
  const [error, setError] = useState<string>();
  const writing = useRef(false);
  const negative = signed && sign === 'negative';
  const minor = keypadToMinor(digits, currency) * (negative ? -1 : 1);

  const submit = async () => {
    if (writing.current || minor === 0) return;
    writing.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await onSubmit(minor);
      onClose();
    } catch (cause) {
      const key = cause instanceof Error && cause.message.startsWith('error.')
        ? cause.message
        : 'error.operationFailed';
      setError(translateMaybe(locale, key));
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="px-4 pb-1">
      {hint && <p className="pb-3 text-[14px] leading-snug text-[var(--label-secondary)]">{hint}</p>}
      <div className="expense-amount">
        <AmountDisplay digits={digits} currency={currency} className={negative ? 'text-[var(--negative)]' : undefined} />
      </div>
      {signed && (
        <Segmented
          className="mt-3"
          disabled={busy}
          value={sign}
          onChange={setSign}
          options={[
            { value: 'positive', label: t('common.deposit') },
            { value: 'negative', label: t('common.withdraw') },
          ]}
        />
      )}
      <Keypad value={digits} onChange={setDigits} currency={currency} disabled={busy} className="mt-3" />
      {error && <p role="alert" className="pt-2 text-sm text-[var(--negative)]">{error}</p>}
      <Button size="lg" full className="mt-3" disabled={busy || minor === 0} onClick={submit}>
        {busy ? t('common.wait') : submitLabel ?? t('common.save')}
      </Button>
    </div>
  );
}
