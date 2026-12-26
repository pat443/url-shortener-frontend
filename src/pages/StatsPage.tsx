import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, getErrorMessage } from '../api/client';
import type { DeviceType, LinkStats, ShortLink } from '../api/types';
import { QueryState } from '../components/QueryState';
import {
  addDaysToDateString,
  formatDayMonth,
  getTodayLjubljanaDateString,
  ljubljanaDayEndUtcIso,
  ljubljanaDayStartUtcIso,
} from '../utils/date';

const DEVICE_LABELS: Record<DeviceType, string> = {
  MOBILE: 'Mobilne naprave',
  DESKTOP: 'Namizne naprave',
  BOT: 'Boti in predogledi',
};

function formatPercent(part: number, total: number): string {
  if (total <= 0) {
    return '0 %';
  }
  const value = Math.round((part / total) * 1000) / 10;
  return `${value.toLocaleString('sl-SI')} %`;
}

export function StatsPage() {
  const { id } = useParams<{ id: string }>();
  const today = getTodayLjubljanaDateString();
  const [fromDate, setFromDate] = useState(() => addDaysToDateString(today, -29));
  const [toDate, setToDate] = useState(today);
  const [includeBots, setIncludeBots] = useState(false);

  const rangeValid = fromDate.length > 0 && toDate.length > 0 && fromDate <= toDate;

  const statsQuery = useQuery({
    queryKey: ['stats', id, fromDate, toDate, includeBots],
    queryFn: () => {
      const params = new URLSearchParams({
        from: ljubljanaDayStartUtcIso(fromDate),
        to: ljubljanaDayEndUtcIso(toDate),
        includeBots: String(includeBots),
      });
      return apiFetch<LinkStats>(`/links/${id ?? ''}/stats?${params.toString()}`);
    },
    enabled: Boolean(id) && rangeValid,
  });

  const linkQuery = useQuery({
    queryKey: ['link', id],
    queryFn: () => apiFetch<ShortLink>(`/links/${id ?? ''}`),
    enabled: Boolean(id),
    retry: false,
  });

  if (!id) {
    return (
      <section className="narrow" aria-labelledby="stats-title">
        <div className="card">
          <h1 id="stats-title" className="page-title">
            Statistika povezave
          </h1>
          <p role="alert" className="form-error">
            Manjka identifikator povezave.
          </p>
          <Link to="/links" className="btn btn-secondary">
            Nazaj na Moje povezave
          </Link>
        </div>
      </section>
    );
  }

  const stats = statsQuery.data;
  const isEmpty =
    stats !== undefined && stats.totalClicks === 0 && stats.botClicks === 0 && stats.byDay.length === 0;
  const maxDayClicks = stats ? Math.max(1, ...stats.byDay.map((day) => day.clicks)) : 1;
  const totalDeviceClicks = stats
    ? stats.byDevice.reduce((sum, item) => sum + item.clicks, 0)
    : 0;

  return (
    <section aria-labelledby="stats-title" className="stack">
      <div className="page-head">
        <h1 id="stats-title" className="page-title">
          Statistika {linkQuery.data ? `povezave /r/${linkQuery.data.code}` : 'povezave'}
        </h1>
        <p className="muted page-subtitle">
          <Link to="/links">← Nazaj na Moje povezave</Link>
          {linkQuery.data ? (
            <>
              {' · '}
              <span className="break-anywhere">Cilj: {linkQuery.data.targetUrl}</span>
            </>
          ) : null}
        </p>
      </div>

      <div className="card" aria-labelledby="stats-filter-title">
        <h2 id="stats-filter-title" className="card-title">
          Obdobje in prikaz
        </h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="stats-from">Od</label>
            <input
              id="stats-from"
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="stats-to">Do</label>
            <input
              id="stats-to"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
        </div>
        <p className="field-hint">
          Dnevi in ure so v časovnem pasu Europe/Ljubljana (S-12). Kliki botov in predogledov se
          privzeto ne štejejo v povzetek (ADR-003).
        </p>
        <div className="filter-actions">
          <label className="checkbox-field" htmlFor="stats-include-bots">
            <input
              id="stats-include-bots"
              type="checkbox"
              checked={includeBots}
              onChange={(event) => setIncludeBots(event.target.checked)}
            />
            <span>Vključi bote in predoglede</span>
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={statsQuery.isFetching || !rangeValid}
            onClick={() => {
              void statsQuery.refetch();
            }}
          >
            {statsQuery.isFetching ? 'Osveževanje ...' : 'Osveži'}
          </button>
        </div>
      </div>

      {!rangeValid ? (
        <div className="card">
          <p role="alert" className="form-error">
            Datum »Od« mora biti pred datumom »Do« oziroma enak.
          </p>
        </div>
      ) : (
        <div className="card" aria-labelledby="stats-results-title">
          <h2 id="stats-results-title" className="card-title">
            Rezultati
          </h2>
          <QueryState
            isLoading={statsQuery.isLoading}
            isError={statsQuery.isError}
            errorMessage={getErrorMessage(statsQuery.error)}
            onRetry={() => {
              void statsQuery.refetch();
            }}
            isEmpty={isEmpty}
            emptyMessage="V izbranem obdobju ni zabeleženih klikov."
            loadingMessage="Nalaganje statistike ..."
          >
            {stats ? (
              <>
                <div className="summary-grid">
                  <article className="stat-card">
                    <h3 className="stat-label">Skupaj klikov</h3>
                    <p className="stat-value">{stats.totalClicks}</p>
                    <p className="muted small">
                      {stats.includeBots ? 'vključno z boti' : 'brez botov in predogledov'}
                    </p>
                  </article>
                  <article className="stat-card">
                    <h3 className="stat-label">Različni obiskovalci</h3>
                    <p className="stat-value">{stats.uniqueVisitors}</p>
                    <p className="muted small">po dnevno soljenem HMAC (R6)</p>
                  </article>
                  <article className="stat-card">
                    <h3 className="stat-label">Boti / predogledi</h3>
                    <p className="stat-value">{stats.botClicks}</p>
                    <p className="muted small">
                      {stats.includeBots ? 'že vključeni v povzetek' : 'izključeni iz povzetka'}
                    </p>
                  </article>
                </div>

                <h3 className="section-title">Kliki po dnevih (Europe/Ljubljana)</h3>
                {stats.byDay.length === 0 ? (
                  <p className="muted">V izbranem obdobju ni klikov za izbrani prikaz.</p>
                ) : (
                  <ol className="bar-list" aria-label="Kliki po dnevih">
                    {stats.byDay.map((day) => {
                      const width = Math.max(4, Math.round((day.clicks / maxDayClicks) * 100));
                      return (
                        <li key={day.date} className="bar-row">
                          <span className="bar-label">{formatDayMonth(day.date)}</span>
                          <span className="bar-track" aria-hidden="true">
                            <span className="bar-fill" style={{ width: `${width}%` }} />
                          </span>
                          <span className="bar-value">
                            {day.clicks} klikov · {day.uniqueVisitors} razl.
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                <div className="stats-columns">
                  <div>
                    <h3 className="section-title">Naprave</h3>
                    <ul className="breakdown-list">
                      {stats.byDevice.map((item) => (
                        <li key={item.device} className="breakdown-row">
                          <span>
                            <strong>{DEVICE_LABELS[item.device]}</strong>{' '}
                            <span className="muted">({item.device})</span>
                          </span>
                          <span>
                            {item.clicks} ({formatPercent(item.clicks, totalDeviceClicks)})
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="section-title">Viri (referrer host)</h3>
                    {stats.byReferrer.length === 0 ? (
                      <p className="muted">Ni podatkov o virih za izbrani prikaz.</p>
                    ) : (
                      <ul className="breakdown-list">
                        {stats.byReferrer.map((item) => (
                          <li key={item.host ?? 'direct'} className="breakdown-row">
                            <span className="break-anywhere">
                              {item.host ?? 'Neposredni obisk'}
                            </span>
                            <span>{item.clicks}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <p className="muted small">
                  Obdobje: {stats.from} – {stats.to} (UTC)
                </p>
              </>
            ) : null}
          </QueryState>
        </div>
      )}
    </section>
  );
}
