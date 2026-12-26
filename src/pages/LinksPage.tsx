import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiDelete, apiFetchList, buildShortUrl, getErrorMessage } from '../api/client';
import type { ShortLink } from '../api/types';
import { QueryState } from '../components/QueryState';
import { QrModal } from '../components/QrModal';
import { CreateLinkForm } from '../features/links/CreateLinkForm';
import { LinkCard } from '../features/links/LinkCard';

const PAGE_SIZE = 20;

export function LinksPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [qrLink, setQrLink] = useState<ShortLink | null>(null);
  const [createdLink, setCreatedLink] = useState<ShortLink | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const linksQuery = useQuery({
    queryKey: ['links', page],
    queryFn: () => apiFetchList<ShortLink>(`/links?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/links/${id}`),
    onSuccess: (_data, _id, _context) => {
      setDeleteError(null);
      if (linksQuery.data?.items.length === 1 && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      }
      void queryClient.invalidateQueries({ queryKey: ['links'] });
    },
    onError: (error) => {
      setDeleteError(getErrorMessage(error));
    },
  });

  const total = linksQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items = linksQuery.data?.items ?? [];

  const handleDelete = (link: ShortLink): void => {
    if (window.confirm(`Resnično želite izbrisati povezavo /r/${link.code}?`)) {
      deleteMutation.mutate(link.id);
    }
  };

  return (
    <section aria-labelledby="links-title" className="stack">
      <div className="page-head">
        <h1 id="links-title" className="page-title">
          Moje povezave
        </h1>
        <p className="muted page-subtitle">
          Ustvarjajte, kopirajte, delite in upravljajte svoje kratke povezave.
        </p>
      </div>

      {createdLink ? (
        <div className="notice notice-ok" role="status">
          Povezava je ustvarjena:{' '}
          <a href={buildShortUrl(createdLink.code)} target="_blank" rel="noreferrer" className="break-anywhere">
            {buildShortUrl(createdLink.code)}
          </a>
        </div>
      ) : null}

      <CreateLinkForm onCreated={(link) => {
        setCreatedLink(link);
        setPage(1);
      }} />

      <div className="card" aria-labelledby="links-list-title">
        <h2 id="links-list-title" className="card-title">
          Seznam povezav {linksQuery.data ? `(skupaj: ${linksQuery.data.total})` : ''}
        </h2>

        {deleteError ? (
          <p role="alert" className="form-error">
            {deleteError}
          </p>
        ) : null}

        <QueryState
          isLoading={linksQuery.isLoading}
          isError={linksQuery.isError}
          errorMessage={getErrorMessage(linksQuery.error)}
          onRetry={() => {
            void linksQuery.refetch();
          }}
          isEmpty={items.length === 0}
          emptyMessage="Še nimate kratkih povezav. Ustvarite prvo z obrazcem zgoraj."
          loadingMessage="Nalaganje povezav ..."
        >
          <ul className="link-list">
            {items.map((link) => (
              <LinkCard
                key={link.id}
                link={link}
                isDeleting={deleteMutation.isPending && deleteMutation.variables === link.id}
                onQr={(selected) => setQrLink(selected)}
                onDelete={handleDelete}
              />
            ))}
          </ul>

          <nav className="pagination" aria-label="Stranjenje povezav">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Prejšnja stran
            </button>
            <span className="pagination-info" aria-live="polite">
              Stran {page} od {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Naslednja stran
            </button>
          </nav>
        </QueryState>
      </div>

      {qrLink ? (
        <QrModal url={buildShortUrl(qrLink.code)} code={qrLink.code} onClose={() => setQrLink(null)} />
      ) : null}
    </section>
  );
}
