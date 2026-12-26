import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL, fetchHealth } from '../api/client';
import { QueryState } from '../components/QueryState';
import { formatDateTimeLjubljana } from '../utils/date';

export function HomePage() {
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: 1,
  });

  return (
    <section aria-labelledby="home-title">
      <div className="card">
        <h1 id="home-title" style={{ marginTop: 0 }}>
          Krajšalnik povezav
        </h1>
        <p>
          Spletna aplikacija za ustvarjanje kratkih povezav z omejitvami (potek, največje število
          klikov, geslo), pregled statistike klikov in prijavo zlorab.
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>
          Začetna različica za preverjanje produkcijske postavitve (S-17). Uporabljeni so izključno
          izmišljeni podatki.
        </p>
      </div>

      <div className="card" aria-labelledby="health-title">
        <h2 id="health-title" style={{ marginTop: 0, fontSize: '1.125rem' }}>
          Stanje zaledja in baze
        </h2>
        <QueryState
          isLoading={healthQuery.isLoading}
          isError={healthQuery.isError}
          errorMessage={
            healthQuery.error instanceof Error
              ? healthQuery.error.message
              : 'Zaledje ni dosegljivo.'
          }
          onRetry={() => {
            void healthQuery.refetch();
          }}
        >
          {healthQuery.data ? (
            <div>
              <p>
                <span className="badge badge-ok">
                  API: {healthQuery.data.status} · Baza: {healthQuery.data.database}
                </span>
              </p>
              <p className="muted" style={{ marginBottom: '0.5rem' }}>
                Čas strežnika (Europe/Ljubljana):{' '}
                <strong>{formatDateTimeLjubljana(healthQuery.data.timestamp)}</strong>
              </p>
              <a
                href={`${API_BASE_URL}/docs`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                Odpri Swagger dokumentacijo (/docs)
              </a>
            </div>
          ) : null}
        </QueryState>
      </div>
    </section>
  );
}
