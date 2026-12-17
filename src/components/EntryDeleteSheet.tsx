import { ConfirmSheet } from '@/components/ConfirmSheet';
import { deleteTopUp, deleteTx } from '@/db/repo';
import { formatMoney } from '@/lib/money';
import { useTranslation } from '@/state/I18nContext';

export type PendingEntryDeletion = {
  id: number;
  kind: 'expense' | 'topUp';
  amountMinor: number;
  open: boolean;
};

export function EntryDeleteSheet({ entry, currency, onClose }: {
  entry: PendingEntryDeletion | null;
  currency: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  if (!entry) return null;
  const remove = entry.kind === 'expense' ? deleteTx : deleteTopUp;

  return (
    <ConfirmSheet
      open={entry.open}
      onClose={onClose}
      title={t(`${entry.kind}.deleteTitle`)}
      message={t(`${entry.kind}.deleteMessage`, { amount: formatMoney(entry.amountMinor, currency) })}
      confirmLabel={t('common.delete')}
      destructive
      onConfirm={() => remove(entry.id)}
    />
  );
}
