import type { ReactNode } from 'react';

interface QueryStateProps {
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyMessage?: string;
  loadingMessage?: string;
  children: ReactNode;
}

/**
 * Enforces the 4 required UI data states (S-14):
 * loading, error with retry, empty, and data.
 */
export function QueryState({
  isLoading,
  isError,
  errorMessage,
  onRetry,
  isEmpty = false,
  emptyMessage = 'Ni podatkov za prikaz.',
  loadingMessage = 'Nalaganje podatkov ...',
  children,
}: QueryStateProps) {
  if (isLoading) {
    return (
      <p className="muted" role="status" aria-live="polite">
        {loadingMessage}
      </p>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="state-box">
        <p className="badge badge-err">{errorMessage ?? 'Prišlo je do napake pri nalaganju.'}</p>
        {onRetry ? (
          <div className="state-action">
            <button type="button" className="btn btn-secondary" onClick={onRetry}>
              Poskusi znova
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <p className="muted" role="status">
        {emptyMessage}
      </p>
    );
  }

  return <>{children}</>;
}
