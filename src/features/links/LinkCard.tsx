import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buildShortUrl } from '../../api/client';
import type { LinkStatus, ShortLink } from '../../api/types';
import { formatDateTimeLjubljana } from '../../utils/date';

const STATUS_LABELS: Record<LinkStatus, string> = {
  ACTIVE: 'Aktivna',
  EXPIRED: 'Potekla',
  EXHAUSTED: 'Izčrpana',
  DISABLED: 'Onemogočena',
};

const STATUS_CLASSES: Record<LinkStatus, string> = {
  ACTIVE: 'badge badge-ok',
  EXPIRED: 'badge badge-warn',
  EXHAUSTED: 'badge badge-warn',
  DISABLED: 'badge badge-err',
};

interface LinkCardProps {
  link: ShortLink;
  isDeleting: boolean;
  onQr: (link: ShortLink) => void;
  onDelete: (link: ShortLink) => void;
}

export function LinkCard({ link, isDeleting, onQr, onDelete }: LinkCardProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const shortUrl = buildShortUrl(link.code);

  const handleCopy = (): void => {
    if (!navigator.clipboard) {
      setCopyState('error');
      return;
    }
    navigator.clipboard
      .writeText(shortUrl)
      .then(() => {
        setCopyState('copied');
        window.setTimeout(() => setCopyState('idle'), 2500);
      })
      .catch(() => {
        setCopyState('error');
      });
  };

  return (
    <li className="link-card">
      <div className="link-card-head">
        <span className={STATUS_CLASSES[link.status]}>{STATUS_LABELS[link.status]}</span>
        <a href={shortUrl} target="_blank" rel="noreferrer" className="short-url break-anywhere">
          {shortUrl}
        </a>
      </div>

      <p className="break-anywhere link-target">
        <span className="muted">Cilj: </span>
        {link.targetUrl}
      </p>

      <dl className="meta-grid">
        <div>
          <dt>Kliki</dt>
          <dd>
            {link.clickCount} / {link.maxClicks ?? '∞'}
          </dd>
        </div>
        <div>
          <dt>Poteče</dt>
          <dd>{link.expiresAt ? formatDateTimeLjubljana(link.expiresAt) : 'brez poteka'}</dd>
        </div>
        <div>
          <dt>Geslo</dt>
          <dd>{link.hasPassword ? 'zaščiteno z geslom' : 'brez gesla'}</dd>
        </div>
      </dl>

      <div className="action-row">
        <button type="button" className="btn btn-secondary" onClick={handleCopy}>
          {copyState === 'copied' ? 'Kopirano ✓' : 'Kopiraj'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => onQr(link)}>
          QR koda
        </button>
        <Link to={`/links/${link.id}/stats`} className="btn btn-secondary">
          Statistika
        </Link>
        <Link to={`/links/${link.id}/edit`} className="btn btn-secondary">
          Uredi
        </Link>
        <button
          type="button"
          className="btn btn-danger"
          disabled={isDeleting}
          onClick={() => onDelete(link)}
        >
          {isDeleting ? 'Brisanje ...' : 'Izbriši'}
        </button>
      </div>

      <p role="status" aria-live="polite" className="copy-status">
        {copyState === 'copied'
          ? 'Kratka povezava je kopirana v odložišče.'
          : copyState === 'error'
            ? `Kopiranje ni uspelo. Ročno kopirajte: ${shortUrl}`
            : ''}
      </p>
    </li>
  );
}
