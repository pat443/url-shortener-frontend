import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { ApiRequestError, apiPost, getErrorMessage } from '../api/client';
import type { UnlockResult } from '../api/types';
import { unlockLinkSchema, type UnlockLinkFormValues } from '../schemas/unlock';

interface SubmitError {
  message: string;
  statusCode: number | null;
}

export function UnlockPage() {
  const { code } = useParams<{ code: string }>();
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UnlockLinkFormValues>({
    resolver: zodResolver(unlockLinkSchema),
    defaultValues: { password: '' },
  });

  const mutation = useMutation({
    mutationFn: (password: string) =>
      apiPost<UnlockResult>(`/r/${encodeURIComponent(code ?? '')}/unlock`, { password }),
    onSuccess: (data) => {
      let target: URL;
      try {
        target = new URL(data.targetUrl);
      } catch {
        setSubmitError({ message: 'Ciljni URL ni veljaven.', statusCode: null });
        return;
      }
      if (target.protocol !== 'http:' && target.protocol !== 'https:') {
        setSubmitError({ message: 'Ciljni URL ni dovoljen.', statusCode: null });
        return;
      }
      window.location.assign(target.toString());
    },
  });

  const onSubmit = handleSubmit((values) => {
    setSubmitError(null);
    mutation.mutate(values.password, {
      onError: (error) => {
        if (error instanceof ApiRequestError) {
          const retrySuffix =
            error.statusCode === 429 && error.retryAfterSeconds !== null
              ? ` Poskusite znova čez ${error.retryAfterSeconds} s.`
              : '';
          setSubmitError({ message: `${getErrorMessage(error)}${retrySuffix}`, statusCode: error.statusCode });
          return;
        }
        setSubmitError({ message: getErrorMessage(error), statusCode: null });
      },
    });
  });

  if (!code) {
    return (
      <section className="narrow" aria-labelledby="unlock-title">
        <div className="card">
          <h1 id="unlock-title" className="page-title">
            Manjka koda povezave
          </h1>
          <p role="alert" className="form-error">
            Naslov ne vsebuje kode povezave.
          </p>
          <Link to="/" className="btn btn-secondary">
            Nazaj na začetno stran
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="narrow" aria-labelledby="unlock-title">
      <div className="card">
        <h1 id="unlock-title" className="page-title">
          Ta povezava je zaščitena z geslom
        </h1>
        <p className="muted">
          Za dostop do ciljne povezave <strong>/r/{code}</strong> vnesite geslo. Klik se zabeleži
          šele po pravilnem geslu.
        </p>

        {submitError ? (
          <div role="alert" className="form-error">
            <p>{submitError.message}</p>
            {submitError.statusCode === 404 || submitError.statusCode === 410 ? (
              <p>
                <Link to={`/error?status=${submitError.statusCode}&code=${encodeURIComponent(code)}`}>
                  Odpri stran z napako
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={onSubmit} noValidate className="form-stack">
          <div className="field">
            <label htmlFor="unlock-password">Geslo za povezavo *</label>
            <input
              id="unlock-password"
              type="password"
              autoComplete="off"
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={errors.password ? 'unlock-password-error' : 'unlock-password-hint'}
              {...register('password')}
            />
            <p id="unlock-password-hint" className="field-hint">
              Največ 5 napačnih poskusov v 15 minutah na to povezavo in IP naslov.
            </p>
            {errors.password ? (
              <p id="unlock-password-error" className="field-error">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <button type="submit" className="btn" disabled={mutation.isPending}>
            {mutation.isPending ? 'Preverjanje ...' : 'Odpri ciljno povezavo'}
          </button>
        </form>

        <p className="form-footer">
          Sumite na zlorabo?{' '}
          <Link to={`/report/${encodeURIComponent(code)}`}>Prijavi to povezavo</Link>
        </p>
      </div>
    </section>
  );
}
