import { useRef, useState } from 'react';
import { Button } from './ui/Button';
import { Sheet } from './ui/Sheet';
import { useTranslation } from '@/state/I18nContext';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
};

export function ConfirmSheet({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  destructive,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  const writing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const close = () => {
    setError(false);
    onClose();
  };

  const confirm = async () => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError(false);
    try {
      await onConfirm();
      close();
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} label={title} busy={busy}>
      <div className="px-5 pt-4 pb-2">
        <h2 className="text-[20px] font-bold tracking-[-0.02em]">{title}</h2>
        <p className="mt-1.5 text-[15px] leading-snug text-[var(--label-secondary)]">{message}</p>

        {error && <p role="alert" className="mt-3 text-sm text-[var(--negative)]">{t('error.operationFailed')}</p>}
        <div className="mt-5 space-y-2">
          <Button
            size="lg"
            full
            variant={destructive ? 'destructive' : 'filled'}
            disabled={busy}
            onClick={confirm}
          >
            {busy ? t('common.wait') : confirmLabel ?? t('common.confirmContinue')}
          </Button>
          <Button size="lg" full variant="tinted" disabled={busy} onClick={close}>
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
