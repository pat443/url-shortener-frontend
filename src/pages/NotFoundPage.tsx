import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="narrow" aria-labelledby="not-found-title">
      <div className="card state-card">
        <p className="state-icon" aria-hidden="true">
          !
        </p>
        <h1 id="not-found-title" className="page-title">
          Stran ne obstaja (404)
        </h1>
        <p>Zahtevana stran v aplikaciji ne obstaja.</p>
        <div className="button-row">
          <Link to="/" className="btn">
            Nazaj na začetno stran
          </Link>
        </div>
      </div>
    </section>
  );
}
