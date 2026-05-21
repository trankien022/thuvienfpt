import { cn } from '@/lib/utils';

type FallbackSize = 'card' | 'hero' | 'thumb';

const SIZE_STYLES: Record<FallbackSize, { title: string; author: string; padding: string; clamp: string }> = {
  card: {
    title: 'text-[15px] leading-[20px] font-semibold',
    author: 'text-[11px] mt-1',
    padding: 'p-4',
    clamp: 'line-clamp-3',
  },
  hero: {
    title: 'text-[22px] leading-[28px] font-bold',
    author: 'text-[13px] mt-2',
    padding: 'p-5',
    clamp: 'line-clamp-4',
  },
  thumb: {
    title: 'sr-only',
    author: 'sr-only',
    padding: 'p-1',
    clamp: '',
  },
};

export function BookCoverFallback({
  title,
  author,
  size = 'card',
}: {
  title: string;
  author?: string;
  size?: FallbackSize;
}) {
  const s = SIZE_STYLES[size];
  return (
    <div
      className={cn(
        'w-full h-full flex flex-col items-center justify-center text-center bg-gradient-to-br from-blue-100 via-blue-50 to-slate-50',
        s.padding,
      )}
      aria-hidden={size === 'thumb' ? true : undefined}
    >
      <span className={cn('text-blue-700', s.title, s.clamp)}>{title}</span>
      {author && size !== 'thumb' && (
        <span className={cn('text-slate-500', s.author)}>{author}</span>
      )}
    </div>
  );
}
