import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { API_BASE_URL, apiFetch, getErrorMessage } from '../api/client';
import type { HealthResponse } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { QueryState } from '../components/QueryState';
import { formatDateTimeLjubljana } from '../utils/date';

export function HomePage() {
  const { user } = useAuth();
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch<HealthResponse>('/health'),
    retry: 1,
  });

  return (
    <section aria-labelledby="home-title" className="stack">
      <div className="card hero">
        <h1 id="home-title" className="page-title">
          Krajšalnik povezav
        </h1>
        <p>
          Spletna aplikacija za ustvarjanje kratkih povezav z omejitvami (potek, največje število
          klikov, geslo), pregled statistike klikov in prijavo zlorab.
        </p>
        <p className="muted">
          Študentski projekt. Uporabljeni so izključno izmišljeni podatki (S-25).
        </p>
        <div className="button-row">
          {user ? (
            <>
              <Link to="/links" className="btn">
                Moje povezave
              </Link>
              {user.role === 'ADMIN' ? (
                <Link to="/admin" className="btn btn-secondary">
                  Prijave zlorab
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <Link to="/login" className="btn">
                Prijava
              </Link>
              <Link to="/register" className="btn btn-secondary">
                Registracija
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="feature-grid">
        <article className="card">
          <h2 className="card-title">Moje povezave</h2>
          <p className="muted">
            Ustvarite naključno ali lastno kodo, nastavite potek, omejitev klikov in geslo, kopirajte
            naslov ali prenesite QR kodo.
          </p>
        </article>
        <article className="card">
          <h2 className="card-title">Statistika</h2>
          <p className="muted">
            Spremljajte klike po dnevih, napravah in virih ter število različnih obiskovalcev v
            izbranem obdobju.
          </p>
        </article>
        <article className="card">
          <h2 className="card-title">Varnost in zlorabe</h2>
          <p className="muted">
            Javni obiskovalci lahko prijavijo sumljive povezave, skrbnik pa jih pregleda in po
            potrebi onemogoči.
          </p>
        </article>
      </div>

      <div className="card" aria-labelledby="health-title">
        <h2 id="health-title" className="card-title">
          Stanje zaledja in baze
        </h2>
        <QueryState
          isLoading={healthQuery.isLoading}
          isError={healthQuery.isError}
          errorMessage={getErrorMessage(healthQuery.error)}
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
              <p className="muted">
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
