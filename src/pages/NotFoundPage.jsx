import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <div className="festive-card p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-crimson-700">404</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-forest-950">
            Page Not Found
          </h1>
          <p className="mt-2 text-sm text-forest-700">
            The Christmas page you are looking for doesn&apos;t exist or has moved.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-forest-800"
          >
            <Home className="h-4 w-4" />
            Return Home
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
