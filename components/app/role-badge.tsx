import { ROLE_LABELS } from '@/lib/permissions';
import type { Role } from '@/lib/db/schema';
import { cn } from '@/lib/utils';

const ROLE_CLASSES: Record<Role, string> = {
  admin: 'bg-blue-50 text-blue-600 border-blue-200',
  librarian: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  member: 'bg-slate-50 text-slate-700 border-slate-200',
};

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border font-semibold text-[12px] leading-[18px] px-2.5 py-1',
        ROLE_CLASSES[role],
        className,
      )}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}
