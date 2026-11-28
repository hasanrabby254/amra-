import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AmraApp } from '@/components/AmraApp';

export default function HomePage() {
  return (
    <ErrorBoundary>
      <AmraApp />
    </ErrorBoundary>
  );
}
