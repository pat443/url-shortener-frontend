import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiFetchList, apiPost, buildShortUrl, getErrorMessage } from '../api/client';
import type { AbuseReport, AbuseReportStatus, AdminDisableResult, ResolveReportResult } from '../api/types';
import { QueryState } from '../components/QueryState';
import { formatDateTimeLjubljana } from '../utils/date';

const PAGE_SIZE = 20;

export function AdminPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'' | AbuseReportStatus>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const reportsQuery = useQuery({
    queryKey: ['admin-reports', page, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (statusFilter) {
        params.set('status', statusFilter);
      }
      return apiFetchList<AbuseReport>(`/admin/reports?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const disableMutation = useMutation({
    mutationFn: (linkId: string) =>
      apiPost<AdminDisableResult>(`/admin/links/${encodeURIComponent(linkId)}/disable`, {}),
    onSuccess: (result) => {
      setActionError(null);
      setActionMessage(
        `Povezava /r/${result.link.code} je onemogočena. Samodejno rešenih prijav: ${result.resolvedReports}.`,
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    },
    onError: (error) => {
      setActionMessage(null);
      setActionError(getErrorMessage(error));
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (reportId: string) =>
      apiPost<ResolveReportResult>(`/admin/reports/${encodeURIComponent(reportId)}/resolve`, {}),
    onSuccess: () => {
      setActionError(null);
      setActionMessage('Prijava je označena kot rešena.');
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    },
    onError: (error) => {
      setActionMessage(null);
      setActionError(getErrorMessage(error));
    },
  });

  const items = reportsQuery.data?.items ?? [];
  const total = reportsQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleDisable = (report: AbuseReport): void => {
    if (window.confirm(`Resnično želite onemogočiti povezavo /r/${report.linkCode}?`)) {
      disableMutation.mutate(report.linkId);
    }
  };

  return (
    <section aria-labelledby="admin-title" className="stack">
      <div className="page-head">
        <h1 id="admin-title" className="page-title">
          Prijave zlorab
        </h1>
        <p className="muted page-subtitle">
          Preglejte prijave javnosti in po potrebi onemogočite povezavo (V2, E6).
        </p>
      </div>

      <div className="card" aria-labelledby="admin-filter-title">
        <h2 id="admin-filter-title" className="card-title">
          Filter
        </h2>
        <div className="field field-inline">
          <label htmlFor="admin-status-filter">Status prijav</label>
          <select
            id="admin-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as '' | AbuseReportStatus);
              setPage(1);
            }}
          >
            <option value="">Vse prijave</option>
            <option value="OPEN">Odprte</option>
            <option value="RESOLVED">Rešene</option>
          </select>
        </div>
      </div>

      {actionMessage ? (
        <div className="notice notice-ok" role="status">
          {actionMessage}
        </div>
      ) : null}
      {actionError ? (
        <p role="alert" className="form-error">
          {actionError}
        </p>
      ) : null}

      <div className="card" aria-labelledby="admin-list-title">
        <h2 id="admin-list-title" className="card-title">
          Prijave {reportsQuery.data ? `(skupaj: ${reportsQuery.data.total})` : ''}
        </h2>

        <QueryState
          isLoading={reportsQuery.isLoading}
          isError={reportsQuery.isError}
          errorMessage={getErrorMessage(reportsQuery.error)}
          onRetry={() => {
            void reportsQuery.refetch();
          }}
          isEmpty={items.length === 0}
          emptyMessage="Trenutno ni prijav zlorab za izbrani filter."
          loadingMessage="Nalaganje prijav ..."
        >
          <ul className="report-list">
            {items.map((report) => {
              const isDisabling =
                disableMutation.isPending && disableMutation.variables === report.linkId;
              const isResolving =
                resolveMutation.isPending && resolveMutation.variables === report.id;
              return (
                <li key={report.id} className="report-card">
                  <div className="link-card-head">
                    <span className={report.status === 'OPEN' ? 'badge badge-warn' : 'badge badge-ok'}>
                      {report.status === 'OPEN' ? 'Odprta' : 'Rešena'}
                    </span>
                    <strong>/r/{report.linkCode}</strong>
                    <span className="muted small">
                      Prijavljeno: {formatDateTimeLjubljana(report.createdAt)}
                    </span>
                  </div>

                  <p className="break-anywhere">
                    <span className="muted">Cilj: </span>
                    {report.linkTargetUrl}
                  </p>
                  <p className="break-anywhere">
                    <span className="muted">Razlog: </span>
                    {report.reason}
                  </p>
                  <p className="muted small">
                    {report.linkDisabledAt
                      ? `Povezava je onemogočena (${formatDateTimeLjubljana(report.linkDisabledAt)}).`
                      : 'Povezava je aktivna.'}
                  </p>

                  <div className="action-row">
                    <a
                      href={buildShortUrl(report.linkCode)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                    >
                      Odpri povezavo
                    </a>
                    {report.status === 'OPEN' ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={isResolving}
                        onClick={() => resolveMutation.mutate(report.id)}
                      >
                        {isResolving ? 'Shranjevanje ...' : 'Označi kot rešeno'}
                      </button>
                    ) : null}
                    {report.linkDisabledAt === null ? (
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={isDisabling}
                        onClick={() => handleDisable(report)}
                      >
                        {isDisabling ? 'Onemogočanje ...' : 'Onemogoči povezavo'}
                      </button>
                    ) : (
                      <span className="badge badge-err">Povezava onemogočena</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <nav className="pagination" aria-label="Stranjenje prijav">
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
    </section>
  );
}
