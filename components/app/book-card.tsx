import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BookCoverFallback } from '@/components/app/book-cover-fallback';
import { cn } from '@/lib/utils';

export type BookCardData = {
  id: string;
  title: string;
  author: string;
  coverUrl?: string | null;
  categoryName?: string | null;
  shelf?: string | null;
  totalCopies: number;
  availableCopies: number;
};

export function BookCard({ book }: { book: BookCardData }) {
  const available = book.availableCopies > 0;

  return (
    <Link
      href={`/books/${book.id}`}
      className={cn(
        'group block bg-white border border-slate-200 rounded-2xl p-5 shadow-card cursor-pointer',
        'transition-all duration-[250ms] ease-std hover:shadow-card-hover hover:border-blue-100 hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2',
      )}
    >
      <div className="aspect-[3/4] rounded-lg bg-gradient-to-br from-slate-100 to-slate-50 overflow-hidden mb-3.5 relative">
        {book.coverUrl ? (
          <Image
            src={book.coverUrl}
            alt={book.title}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <BookCoverFallback title={book.title} size="card" />
        )}
        {book.categoryName && (
          <div className="absolute top-2 left-2">
            <Badge variant="info" className="bg-white/95 backdrop-blur shadow-card border-blue-200">
              {book.categoryName}
            </Badge>
          </div>
        )}
      </div>

      <h3 className="font-semibold text-[16px] leading-[22px] text-slate-900 line-clamp-2 min-h-[44px]">
        {book.title}
      </h3>
      <p className="text-[13px] text-slate-500 mt-1.5 line-clamp-1">{book.author}</p>

      <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
        {available ? (
          <Badge variant="success">
            <CheckCircle2 className="w-3 h-3" strokeWidth={2.25} aria-hidden />
            Còn {book.availableCopies}/{book.totalCopies}
          </Badge>
        ) : (
          <Badge variant="error">
            <XCircle className="w-3 h-3" strokeWidth={2.25} aria-hidden />
            Hết sách
          </Badge>
        )}
        {book.shelf && (
          <Badge variant="info">Kệ {book.shelf}</Badge>
        )}
      </div>

      <div
        className={cn(
          'mt-3.5 inline-flex items-center justify-center w-full h-10 px-4 rounded-lg text-[14px] font-semibold transition-colors duration-200 ease-std',
          available
            ? 'bg-blue-600 text-white shadow-btn-primary group-hover:bg-blue-700 group-hover:shadow-btn-primary-hover'
            : 'bg-white text-blue-600 border-[1.5px] border-blue-600 group-hover:bg-blue-50',
        )}
        aria-hidden
      >
        Xem chi tiết
      </div>
    </Link>
  );
}
