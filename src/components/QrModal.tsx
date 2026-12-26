import { useEffect, useRef, useState } from 'react';
import * as QRCode from 'qrcode';

interface QrModalProps {
  url: string;
  code: string;
  onClose: () => void;
}

export function QrModal({ url, code, onClose }: QrModalProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    return () => {
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setDataUrl(null);
    setError(null);

    QRCode.toDataURL(url, { width: 280, margin: 2, errorCorrectionLevel: 'M' })
      .then((result) => {
        if (!cancelled) {
          setDataUrl(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('QR kode ni bilo mogoče ustvariti.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title">
        <h2 id="qr-modal-title" className="modal-title">
          QR koda za povezavo
        </h2>
        <p className="break-anywhere muted">
          <strong>{code}</strong> · {url}
        </p>

        {error ? (
          <p role="alert" className="badge badge-err">
            {error}
          </p>
        ) : null}
        {!dataUrl && !error ? (
          <p className="muted" role="status">
            Ustvarjanje QR kode ...
          </p>
        ) : null}
        {dataUrl ? (
          <div className="qr-box">
            <img
              src={dataUrl}
              alt={`QR koda za kratko povezavo ${code}`}
              width={280}
              height={280}
              className="qr-image"
            />
            <a href={dataUrl} download={`qr-${code}.png`} className="btn btn-secondary">
              Prenesi PNG
            </a>
          </div>
        ) : null}

        <div className="modal-actions">
          <button type="button" className="btn" ref={closeButtonRef} onClick={onClose}>
            Zapri
          </button>
        </div>
      </div>
    </div>
  );
}
