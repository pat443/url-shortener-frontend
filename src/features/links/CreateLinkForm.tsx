import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiPost, getErrorMessage } from '../../api/client';
import type { ShortLink } from '../../api/types';
import { createLinkSchema, type CreateLinkFormValues } from '../../schemas/link';
import { ljubljanaLocalInputToUtcIso } from '../../utils/date';

interface CreateLinkBody {
  targetUrl: string;
  code?: string;
  password?: string;
  expiresAt?: string;
  maxClicks?: number;
}

interface CreateLinkFormProps {
  onCreated: (link: ShortLink) => void;
}

const DEFAULT_VALUES: CreateLinkFormValues = {
  targetUrl: '',
  code: '',
  password: '',
  expiresAt: '',
  maxClicks: '',
};

export function CreateLinkForm({ onCreated }: CreateLinkFormProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLinkFormValues>({
    resolver: zodResolver(createLinkSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const mutation = useMutation({
    mutationFn: (body: CreateLinkBody) => apiPost<ShortLink>('/links', body),
    onSuccess: (link) => {
      void queryClient.invalidateQueries({ queryKey: ['links'] });
      reset(DEFAULT_VALUES);
      onCreated(link);
    },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    const body: CreateLinkBody = { targetUrl: values.targetUrl.trim() };
    const code = values.code.trim();
    if (code.length > 0) {
      body.code = code;
    }
    if (values.password.length > 0) {
      body.password = values.password;
    }
    if (values.expiresAt.length > 0) {
      body.expiresAt = ljubljanaLocalInputToUtcIso(values.expiresAt);
    }
    const maxClicks = values.maxClicks.trim();
    if (maxClicks.length > 0) {
      body.maxClicks = Number(maxClicks);
    }
    mutation.mutate(body, {
      onError: (error) => {
        setServerError(getErrorMessage(error));
      },
    });
  });

  const isBusy = isSubmitting || mutation.isPending;

  return (
    <div className="card" aria-labelledby="create-link-title">
      <h2 id="create-link-title" className="card-title">
        Ustvari novo povezavo
      </h2>
      {serverError ? (
        <p role="alert" className="form-error">
          {serverError}
        </p>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="form-stack">
        <div className="form-grid">
          <div className="field field-wide">
            <label htmlFor="create-target-url">Ciljni URL *</label>
            <input
              id="create-target-url"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://primer.si/dolg-naslov"
              aria-invalid={errors.targetUrl ? 'true' : 'false'}
              aria-describedby={errors.targetUrl ? 'create-target-url-error' : 'create-target-url-hint'}
              {...register('targetUrl')}
            />
            <p id="create-target-url-hint" className="field-hint">
              Dovoljeni sta samo shemi http in https; povezave na lastno domeno niso dovoljene.
            </p>
            {errors.targetUrl ? (
              <p id="create-target-url-error" className="field-error">
                {errors.targetUrl.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="create-code">Lastna koda (neobvezno)</label>
            <input
              id="create-code"
              type="text"
              autoComplete="off"
              placeholder="moja-koda"
              aria-invalid={errors.code ? 'true' : 'false'}
              aria-describedby={errors.code ? 'create-code-error' : 'create-code-hint'}
              {...register('code')}
            />
            <p id="create-code-hint" className="field-hint">
              4–20 znakov [A-Za-z0-9-]; brez kode nastane naključna 7-znakovna koda.
            </p>
            {errors.code ? (
              <p id="create-code-error" className="field-error">
                {errors.code.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="create-password">Geslo (neobvezno)</label>
            <input
              id="create-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={errors.password ? 'create-password-error' : 'create-password-hint'}
              {...register('password')}
            />
            <p id="create-password-hint" className="field-hint">
              4–72 znakov. Obiskovalec mora vnesti geslo na strani za odklepanje.
            </p>
            {errors.password ? (
              <p id="create-password-error" className="field-error">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="create-expires-at">Poteče (neobvezno, Europe/Ljubljana)</label>
            <input
              id="create-expires-at"
              type="datetime-local"
              aria-invalid={errors.expiresAt ? 'true' : 'false'}
              aria-describedby={errors.expiresAt ? 'create-expires-at-error' : undefined}
              {...register('expiresAt')}
            />
            {errors.expiresAt ? (
              <p id="create-expires-at-error" className="field-error">
                {errors.expiresAt.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="create-max-clicks">Največ klikov (neobvezno)</label>
            <input
              id="create-max-clicks"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              placeholder="npr. 100"
              aria-invalid={errors.maxClicks ? 'true' : 'false'}
              aria-describedby={errors.maxClicks ? 'create-max-clicks-error' : 'create-max-clicks-hint'}
              {...register('maxClicks')}
            />
            <p id="create-max-clicks-hint" className="field-hint">
              Po doseženi omejitvi povezava vrne 410. Prazno pomeni neomejeno.
            </p>
            {errors.maxClicks ? (
              <p id="create-max-clicks-error" className="field-error">
                {errors.maxClicks.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="button-row">
          <button type="submit" className="btn" disabled={isBusy}>
            {isBusy ? 'Ustvarjanje ...' : 'Ustvari kratko povezavo'}
          </button>
        </div>
      </form>
    </div>
  );
}
