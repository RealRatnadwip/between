import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';

export function NotFoundPage() {
  return (
    <div className="min-h-dvh bg-paper flex flex-col items-center justify-center px-6 py-12 text-center">
      <BrandMark className="mb-8" />
      <p className="stamp-label text-terracotta mb-3">404 · quiet corner</p>
      <h1 className="editorial-heading text-[44px] sm:text-[56px] text-ink lowercase">
        nothing lives on this page.
      </h1>
      <p className="mt-3 text-sm text-ink-soft max-w-sm leading-relaxed">
        this path might have drifted off somewhere. step back into the landing page or explore the
        sample space.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 bg-ink text-paper px-5 py-2.5 text-sm hover:bg-terracotta transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          back to between
        </Link>
        <Link
          to="/app/demo"
          className="inline-flex items-center px-5 py-2.5 text-sm border border-line-strong bg-paper-warm text-ink-soft hover:text-ink transition-colors"
        >
          open demo space
        </Link>
      </div>
    </div>
  );
}
