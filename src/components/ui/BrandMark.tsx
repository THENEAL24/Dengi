import { cn } from '@/lib/cn';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn('brand-mark', className)} aria-hidden="true">
      <img alt="" width={42} height={42} src="/icons/dengi-mark-96.png" />
    </span>
  );
}
