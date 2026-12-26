import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { apiPost, getErrorMessage } from '../api/client';
import type { AbuseReportCreated } from '../api/types';
import { createReportSchema, type CreateReportFormValues } from '../schemas/report';

export function ReportPage() {
  const { code } = useParams<{ code: string }>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [created, setCreated] = useState<AbuseReportCreated | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateReportFormValues>({
    resolver: zodResolver(createReportSchema),
    defaultValues: { reason: '' },
  });

  const mutation = useMutation({
    mutationFn: (reason: string) =>
      apiPost<AbuseReportCreated>(`/r/${encodeURIComponent(code ?? '')}/report`, { reason }),
    onSuccess: (result) => {
      setCreated(result);
    },
  });

  const onSubmit = handleSubmit((values) => {
    setSubmitError(null);
    mutation.mutate(values.reason, {
      onError: (error) => {
        setSubmitError(getErrorMessage(error));
      },
    });
  });

  if (!code) {
    return (
      <section className="narrow" aria-labelledby="report-title">
        <div className="card">
          <h1 id="report-title" className="page-title">
            Prijava zlorabe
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
    <section className="narrow" aria-labelledby="report-title">
      <div className="card">
        <h1 id="report-title" className="page-title">
          Prijava zlorabe povezave
        </h1>
        <p className="muted break-anywhere">
          Koda povezave: <strong>/r/{code}</strong>
        </p>

        {created ? (
          <div role="status" className="notice notice-ok">
            <p>Prijava je bila uspešno poslana. Skrbnik jo bo pregledal.</p>
            <p className="small">Status prijave: {created.status}</p>
            <div className="button-row">
              <Link to="/" className="btn btn-secondary">
                Nazaj na začetno stran
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="muted">
              Opišite, zakaj menite, da je povezava zlonamerna ali zavajajoča. Uporabite samo
              izmišljene podatke.
            </p>

            {submitError ? (
              <p role="alert" className="form-error">
                {submitError}
              </p>
            ) : null}

            <form onSubmit={onSubmit} noValidate className="form-stack">
              <div className="field">
                <label htmlFor="report-reason">Razlog prijave *</label>
                <textarea
                  id="report-reason"
                  rows={5}
                  placeholder="Npr. povezava vodi na lažno prijavno stran ..."
                  aria-invalid={errors.reason ? 'true' : 'false'}
                  aria-describedby={errors.reason ? 'report-reason-error' : 'report-reason-hint'}
                  {...register('reason')}
                />
                <p id="report-reason-hint" className="field-hint">
                  Od 5 do 1000 znakov.
                </p>
                {errors.reason ? (
                  <p id="report-reason-error" className="field-error">
                    {errors.reason.message}
                  </p>
                ) : null}
              </div>

              <div className="button-row">
                <button type="submit" className="btn" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Pošiljanje ...' : 'Pošlji prijavo'}
                </button>
                <Link to="/" className="btn btn-secondary">
                  Prekliči
                </Link>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
