import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="card" aria-labelledby="not-found-title">
      <h1 id="not-found-title" style={{ marginTop: 0 }}>
        Stran ne obstaja (404)
      </h1>
      <p>Zahtevana stran v aplikaciji ne obstaja.</p>
      <Link to="/" className="btn">
        Nazaj na začetno stran
      </Link>
    </section>
  );
}
