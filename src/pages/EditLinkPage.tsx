import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, getErrorMessage } from '../api/client';
import type { ShortLink } from '../api/types';
import { QueryState } from '../components/QueryState';
import { EditLinkForm } from '../features/links/EditLinkForm';

export function EditLinkPage() {
  const { id } = useParams<{ id: string }>();

  const linkQuery = useQuery({
    queryKey: ['link', id],
    queryFn: () => apiFetch<ShortLink>(`/links/${id ?? ''}`),
    enabled: Boolean(id),
  });

  return (
    <section aria-labelledby="edit-link-title" className="narrow-wide stack">
      <div className="page-head">
        <h1 id="edit-link-title" className="page-title">
          Uredi povezavo
        </h1>
        <p className="muted page-subtitle">
          <Link to="/links">← Nazaj na Moje povezave</Link>
        </p>
      </div>

      <QueryState
        isLoading={linkQuery.isLoading}
        isError={linkQuery.isError}
        errorMessage={getErrorMessage(linkQuery.error)}
        onRetry={() => {
          void linkQuery.refetch();
        }}
        isEmpty={!linkQuery.data}
        emptyMessage="Povezava ne obstaja."
        loadingMessage="Nalaganje povezave ..."
      >
        {linkQuery.data ? <EditLinkForm key={linkQuery.data.id} link={linkQuery.data} /> : null}
      </QueryState>
    </section>
  );
}
