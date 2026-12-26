import { Link, useSearchParams } from 'react-router-dom';

export function ErrorPage() {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');
  const code = searchParams.get('code');

  const isGone = status === '410';
  const isNotFound = status === '404';

  const title = isGone
    ? 'Povezava ni več na voljo (410)'
    : isNotFound
      ? 'Povezava ne obstaja (404)'
      : 'Prišlo je do napake';

  const description = isGone
    ? 'Ta kratka povezava je potekla, dosegla največje dovoljeno število klikov ali pa jo je skrbnik onemogočil.'
    : isNotFound
      ? 'Kratka povezava s to kodo ne obstaja. Preverite, ali ste naslov pravilno prepisali.'
      : 'Zahtevane strani ni bilo mogoče prikazati.';

  return (
    <section className="narrow" aria-labelledby="error-title">
      <div className="card state-card">
        <p className="state-icon" aria-hidden="true">
          !
        </p>
        <h1 id="error-title" className="page-title">
          {title}
        </h1>
        <p>{description}</p>
        {code ? (
          <p className="muted break-anywhere">
            Koda povezave: <strong>{code}</strong>
          </p>
        ) : null}
        <div className="button-row">
          <Link to="/" className="btn">
            Nazaj na začetno stran
          </Link>
          {code ? (
            <Link to={`/report/${encodeURIComponent(code)}`} className="btn btn-secondary">
              Prijavi zlorabo
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
