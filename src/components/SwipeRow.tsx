import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { TrashIcon } from './ui/icons';
import { haptic } from '@/lib/haptics';
import { useTranslation } from '@/state/I18nContext';

const ACTION_WIDTH = 84;
const SNAP_THRESHOLD = 44;
const INSTANT_DELETE = 150;
const DRAG_THRESHOLD = 8;

type Gesture = {
  x: number;
  y: number;
  startOffset: number;
  dragging: boolean;
};

export function SwipeRow({ children, onDelete, deleteLabel }: {
  children: ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
}) {
  const { t } = useTranslation();
  const surface = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const dragged = useRef(false);
  const [raised, setRaised] = useState(false);

  const snap = (open: boolean) => {
    surface.current?.removeAttribute('data-dragging');
    surface.current?.style.setProperty('--swipe-x', open ? `-${ACTION_WIDTH}px` : '0px');
    setRaised(open);
  };

  const remove = () => {
    snap(false);
    haptic('warning');
    onDelete();
  };

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged.current = false;
    gesture.current = {
      x: event.clientX,
      y: event.clientY,
      startOffset: raised ? -ACTION_WIDTH : 0,
      dragging: false,
    };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.dragging) {
      if (Math.abs(dy) > DRAG_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
      current.dragging = true;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      surface.current?.setAttribute('data-dragging', '');
    }

    const position = Math.min(0, current.startOffset + dx);
    const offset = position < -ACTION_WIDTH ? -ACTION_WIDTH + (position + ACTION_WIDTH) * 0.45 : position;
    surface.current?.style.setProperty('--swipe-x', `${offset}px`);
  };

  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    gesture.current = null;
    if (!current?.dragging) return;

    const dx = event.clientX - current.x;
    if (event.type !== 'pointerup') snap(raised);
    else if (dx <= -INSTANT_DELETE) remove();
    else snap(current.startOffset + dx < -SNAP_THRESHOLD);
  };

  return (
    <div className="swipe-row">
      <button
        type="button"
        onClick={remove}
        className="swipe-delete"
        tabIndex={raised ? 0 : -1}
        aria-hidden={!raised}
        aria-label={deleteLabel ?? t('common.delete')}
      >
        {deleteLabel ?? <TrashIcon size={21} />}
      </button>
      <div
        ref={surface}
        className="swipe-surface"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={(event) => {
          if (event.target === event.currentTarget) finish(event);
        }}
        onClickCapture={(event) => {
          if (!raised && !(dragged.current && event.detail > 0)) return;
          event.stopPropagation();
          if (!dragged.current || event.detail === 0) snap(false);
          dragged.current = false;
        }}
      >
        {children}
      </div>
    </div>
  );
}
