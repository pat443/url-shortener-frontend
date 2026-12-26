import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { apiPatch, getErrorMessage } from '../../api/client';
import type { ShortLink } from '../../api/types';
import { editLinkSchema, type EditLinkFormValues } from '../../schemas/link';
import { ljubljanaLocalInputToUtcIso, utcIsoToLjubljanaLocalInput } from '../../utils/date';

interface UpdateLinkBody {
  targetUrl: string;
  password?: string | null;
  expiresAt?: string | null;
  maxClicks?: number | null;
}

export function EditLinkForm({ link }: { link: ShortLink }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<EditLinkFormValues>({
    resolver: zodResolver(editLinkSchema),
    defaultValues: {
      targetUrl: link.targetUrl,
      password: '',
      clearPassword: false,
      expiresAt: link.expiresAt ? utcIsoToLjubljanaLocalInput(link.expiresAt) : '',
      maxClicks: link.maxClicks !== null ? String(link.maxClicks) : '',
    },
  });

  const clearPasswordChecked = watch('clearPassword');

  const mutation = useMutation({
    mutationFn: (body: UpdateLinkBody) => apiPatch<ShortLink>(`/links/${link.id}`, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['links'] });
      void queryClient.invalidateQueries({ queryKey: ['link', link.id] });
      navigate('/links', { replace: true });
    },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    const body: UpdateLinkBody = {
      targetUrl: values.targetUrl.trim(),
      expiresAt: values.expiresAt.length > 0 ? ljubljanaLocalInputToUtcIso(values.expiresAt) : null,
      maxClicks: values.maxClicks.trim().length > 0 ? Number(values.maxClicks.trim()) : null,
    };
    if (values.clearPassword) {
      body.password = null;
    } else if (values.password.length > 0) {
      body.password = values.password;
    }
    mutation.mutate(body, {
      onError: (error) => {
        setServerError(getErrorMessage(error));
      },
    });
  });

  const isBusy = mutation.isPending;

  return (
    <div className="card">
      <p className="muted break-anywhere">
        Koda <strong>/r/{link.code}</strong> ostane nespremenjena, da objavljene povezave ne
        prenehajo delovati.
      </p>

      {link.status === 'DISABLED' ? (
        <p className="notice notice-warn" role="status">
          To povezavo je onemogočil skrbnik. Z urejanjem je ni mogoče znova omogočiti.
        </p>
      ) : null}

      {serverError ? (
        <p role="alert" className="form-error">
          {serverError}
        </p>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="form-stack">
        <div className="field">
          <label htmlFor="edit-target-url">Ciljni URL *</label>
          <input
            id="edit-target-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            aria-invalid={errors.targetUrl ? 'true' : 'false'}
            aria-describedby={errors.targetUrl ? 'edit-target-url-error' : 'edit-target-url-hint'}
            {...register('targetUrl')}
          />
          <p id="edit-target-url-hint" className="field-hint">
            Dovoljeni sta samo shemi http in https; povezave na lastno domeno niso dovoljene.
          </p>
          {errors.targetUrl ? (
            <p id="edit-target-url-error" className="field-error">
              {errors.targetUrl.message}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="edit-password">
            {link.hasPassword ? 'Novo geslo (prazno = nespremenjeno)' : 'Geslo (neobvezno)'}
          </label>
          <input
            id="edit-password"
            type="password"
            autoComplete="new-password"
            disabled={clearPasswordChecked}
            aria-invalid={errors.password ? 'true' : 'false'}
            aria-describedby={errors.password ? 'edit-password-error' : 'edit-password-hint'}
            {...register('password')}
          />
          <p id="edit-password-hint" className="field-hint">
            4–72 znakov. Če gesla ne želite spreminjati, pustite polje prazno.
          </p>
          {errors.password ? (
            <p id="edit-password-error" className="field-error">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        {link.hasPassword ? (
          <label className="checkbox-field" htmlFor="edit-clear-password">
            <input id="edit-clear-password" type="checkbox" {...register('clearPassword')} />
            <span>Odstrani geslo s povezave</span>
          </label>
        ) : null}

        <div className="form-grid">
          <div className="field">
            <label htmlFor="edit-expires-at">Poteče (Europe/Ljubljana)</label>
            <input
              id="edit-expires-at"
              type="datetime-local"
              aria-invalid={errors.expiresAt ? 'true' : 'false'}
              aria-describedby={errors.expiresAt ? 'edit-expires-at-error' : 'edit-expires-at-hint'}
              {...register('expiresAt')}
            />
            <p id="edit-expires-at-hint" className="field-hint">
              Prazno pomeni brez poteka.
            </p>
            {errors.expiresAt ? (
              <p id="edit-expires-at-error" className="field-error">
                {errors.expiresAt.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="edit-max-clicks">Največ klikov</label>
            <input
              id="edit-max-clicks"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              aria-invalid={errors.maxClicks ? 'true' : 'false'}
              aria-describedby={errors.maxClicks ? 'edit-max-clicks-error' : 'edit-max-clicks-hint'}
              {...register('maxClicks')}
            />
            <p id="edit-max-clicks-hint" className="field-hint">
              Prazno pomeni brez omejitve klikov.
            </p>
            {errors.maxClicks ? (
              <p id="edit-max-clicks-error" className="field-error">
                {errors.maxClicks.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="button-row">
          <button type="submit" className="btn" disabled={isBusy}>
            {isBusy ? 'Shranjevanje ...' : 'Shrani spremembe'}
          </button>
          <Link to="/links" className="btn btn-secondary">
            Prekliči
          </Link>
        </div>
      </form>
    </div>
  );
}
