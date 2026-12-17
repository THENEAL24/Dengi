import { useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { useTranslation } from '@/state/I18nContext';
import { CloseIcon } from './icons';

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  label?: string;
  action?: ReactNode;
  dismissable?: boolean;
  busy?: boolean;
  className?: string;
};

export function Sheet({ open, onClose, children, title, label, action, dismissable = true, busy = false, className }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ start: number; time: number } | null>(null);
  const [present, setPresent] = useState(open);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog || !panel) return;

    if (open) {
      panel.style.removeProperty('--sheet-drag');
      if (!dialog.open) dialog.showModal();
      setPresent(true);
      return;
    }

    // Keep the dialog in the top layer until its exit finishes, including during quick reopen.
    let canceled = false;
    const finish = () => {
      if (canceled) return;
      dialog.close();
      setPresent(false);
    };
    const animation = panel.getAnimations().find((item) => (item as CSSAnimation).animationName === 'sheet-out');
    if (animation) void animation.finished.then(finish, finish);
    else finish();
    return () => { canceled = true; };
  }, [open]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const viewport = window.visualViewport;
    if (!dialog || !viewport) return;
    const sync = () => {
      dialog.style.setProperty('--sheet-viewport-height', `${viewport.height}px`);
      dialog.style.setProperty('--sheet-viewport-y', `${viewport.offsetTop}px`);
    };
    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
    };
  }, [open, present]);

  if (!open && !present) return null;

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!open || busy || event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { start: event.clientY, time: event.timeStamp };
    panelRef.current?.setAttribute('data-dragging', '');
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const offset = Math.max(0, event.clientY - drag.current.start);
    panelRef.current?.style.setProperty('--sheet-drag', `${offset}px`);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = drag.current;
    if (!gesture) return;
    drag.current = null;
    const panel = panelRef.current;
    panel?.removeAttribute('data-dragging');
    const offset = event.clientY - gesture.start;
    const elapsed = Math.max(1, event.timeStamp - gesture.time);
    if (event.type === 'pointerup' && (offset > 90 || (offset > 24 && offset / elapsed > 0.6))) {
      onClose();
    } else {
      panel?.style.removeProperty('--sheet-drag');
    }
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      className="sheet-dialog"
      data-state={open ? 'open' : 'closing'}
      aria-busy={busy}
      aria-labelledby={title ? id : undefined}
      aria-label={title ? undefined : label}
      onCancel={(event) => {
        event.preventDefault();
        if (open && dismissable && !busy) onClose();
      }}
    >
      <div className="sheet-scrim" aria-hidden="true" onClick={open && dismissable && !busy ? onClose : undefined} />
      <div className={cn('glass-sheet sheet-panel', className)} ref={panelRef} inert={!open}>
        {dismissable && (
          <div
            className="sheet-grab"
            aria-hidden="true"
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
          >
            <span />
          </div>
        )}
        {(title || action) && (
          <header className="sheet-header">
            {title && <h2 id={id}>{title}</h2>}
            {action ?? (dismissable && (
              <button type="button" className="sheet-close pressable" disabled={busy} onClick={onClose} aria-label={t('common.cancel')}>
                <CloseIcon size={20} />
              </button>
            ))}
          </header>
        )}
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
