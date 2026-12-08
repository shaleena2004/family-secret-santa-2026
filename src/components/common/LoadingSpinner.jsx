import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-forest-800">
      <Loader2 className="h-8 w-8 animate-spin text-crimson-700" aria-hidden="true" />
      <p className="text-sm font-medium tracking-wide text-forest-700">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        {content}
      </div>
    );
  }

  return content;
}
