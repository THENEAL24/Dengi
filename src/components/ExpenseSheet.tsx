import { useEffect, useRef, useState } from 'react';
import { AmountDisplay } from './AmountDisplay';
import { Keypad } from './Keypad';
import { Button } from './ui/Button';
import { Sheet } from './ui/Sheet';
import { CalendarIcon, CheckIcon, CloseIcon, NoteIcon, TrashIcon } from './ui/icons';
import type { Category, Tx } from '@/db/db';
import { addTx, deleteTx, updateTx } from '@/db/repo';
import { dayTitle, timeOf, todayIso } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { keypadToMinor, minorToKeypadDigits } from '@/lib/money';
import { useTranslation } from '@/state/I18nContext';

type Props = {
  open: boolean;
  onClose: () => void;
  currency: string;
  categories: Category[];
  editing: Tx | null;
};

export function ExpenseSheet({ open, onClose, currency, categories, editing }: Props) {
  const { t } = useTranslation();
  const [digits, setDigits] = useState(() => editing ? minorToKeypadDigits(editing.amountMinor, currency) : '');
  const [categoryId, setCategoryId] = useState(editing?.categoryId);
  const [note, setNote] = useState(editing?.note ?? '');
  const [date, setDate] = useState(() => editing?.date ?? todayIso());
  const [noteMode, setNoteMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const writing = useRef(false);
  const noteInput = useRef<HTMLInputElement>(null);
  const noteButton = useRef<HTMLButtonElement>(null);
  const categoryStrip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (noteMode) noteInput.current?.focus();
  }, [noteMode]);

  useEffect(() => {
    if (!editing?.categoryId) return;
    const frame = requestAnimationFrame(() => {
      const strip = categoryStrip.current;
      const chip = strip?.querySelector<HTMLElement>(`[data-category="${editing.categoryId}"]`);
      if (strip && chip) strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, [categories, editing]);

  const amountMinor = keypadToMinor(digits, currency);
  const title = editing ? t('expense.edit') : t('expense.new');
  const closeNote = () => {
    setNoteMode(false);
    noteButton.current?.focus();
  };

  const write = async (operation: () => Promise<unknown>, feedback: 'success' | 'warning') => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError(false);
    try {
      await operation();
      onClose();
      haptic(feedback);
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  const save = () => {
    if (amountMinor <= 0) return;
    const draft = { amountMinor, categoryId, note, date };
    const id = editing?.id;
    void write(() => id === undefined ? addTx(draft) : updateTx(id, draft), 'success');
  };

  const id = editing?.id;
  return (
    <Sheet open={open} onClose={onClose} label={title} busy={busy}>
      <div className="sheet-header">
        <h2>{title}</h2>
        <button
          type="button"
          className="sheet-close pressable"
          onClick={onClose}
          disabled={busy}
          aria-label={t('common.cancel')}
        >
          <CloseIcon size={20} />
        </button>
      </div>

      {editing && (
        <p className="-mt-0.5 px-4 pb-2 text-center text-[13px] text-[var(--label-secondary)]">
          {t('expense.recordedAt', { time: timeOf(editing.createdAt) })}
        </p>
      )}

      <div className="expense-amount mx-4">
        <AmountDisplay digits={digits} currency={currency} />
      </div>

      {categories.length > 0 && (
        <div ref={categoryStrip} className="no-scrollbar relative flex gap-2 overflow-x-auto px-4 py-1">
          {categories.map((category) => {
            const active = category.id === categoryId;
            return (
              <button
                key={category.id}
                type="button"
                data-category={category.id}
                aria-pressed={active}
                disabled={busy}
                onClick={() => {
                  setCategoryId(active ? undefined : category.id);
                  haptic('light');
                }}
                className="expense-chip pressable flex shrink-0 items-center gap-1.5 px-3 text-[14px] font-semibold whitespace-nowrap"
              >
                <span aria-hidden="true">{category.emoji}</span>
                {category.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2 px-4 pt-2 pb-3">
        <label className="expense-chip pressable relative flex items-center gap-1.5 px-3 text-[14px]">
          <CalendarIcon size={17} className="text-[var(--label-secondary)]" />
          {dayTitle(date)}
          <input
            type="date"
            value={date}
            disabled={busy}
            onChange={(event) => setDate(event.target.value || todayIso())}
            className="absolute inset-0 w-full opacity-0"
            aria-label={t('expense.dateAria')}
          />
        </label>
        <button
          ref={noteButton}
          type="button"
          disabled={busy}
          onClick={() => setNoteMode(true)}
          className="expense-chip pressable flex min-w-0 items-center gap-1.5 px-3 text-[14px]"
        >
          <NoteIcon size={17} className="shrink-0 text-[var(--label-secondary)]" />
          <span className="truncate">{note || t('common.note')}</span>
        </button>
        {id !== undefined && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void write(() => deleteTx(id), 'warning')}
            className="expense-chip pressable ml-auto grid size-[42px] shrink-0 place-items-center text-[var(--negative)]"
            aria-label={t('expense.deleteAria')}
          >
            <TrashIcon size={18} />
          </button>
        )}
      </div>

      {noteMode ? (
        <div className="flex items-center gap-2 px-4 pb-2">
          <input
            ref={noteInput}
            value={note}
            disabled={busy}
            aria-label={t('common.note')}
            onChange={(event) => setNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') closeNote();
              if (event.key === 'Escape') {
                event.preventDefault();
                closeNote();
              }
            }}
            placeholder={t('expense.notePlaceholder')}
            maxLength={80}
            className="h-11 min-w-0 flex-1 rounded-[var(--radius-control)] bg-[var(--fill-tertiary)] px-3.5 placeholder:text-[var(--label-tertiary)]"
          />
          <Button variant="tinted" onClick={closeNote} aria-label={t('common.done')}>
            <CheckIcon size={20} />
          </Button>
        </div>
      ) : (
        <Keypad value={digits} onChange={setDigits} currency={currency} disabled={busy} className="px-4" />
      )}

      <div className="px-4 pt-3">
        {error && <p role="alert" className="pb-2 text-sm text-[var(--negative)]">{t('error.operationFailed')}</p>}
        <Button full size="lg" onClick={save} disabled={busy || amountMinor <= 0}>
          {busy ? t('common.wait') : editing ? t('common.done') : t('common.add')}
        </Button>
      </div>
    </Sheet>
  );
}
