import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { credentialsSchema, type CredentialsFormValues } from '../schemas/auth';

export function RegisterPage() {
  const { user, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CredentialsFormValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { email: '', password: '' },
  });

  if (user) {
    return <Navigate to="/links" replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await registerUser(values);
      navigate('/links', { replace: true });
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    }
  });

  return (
    <section className="narrow" aria-labelledby="register-title">
      <div className="card">
        <h1 id="register-title" className="page-title">
          Registracija
        </h1>
        <p className="muted">
          Novi uporabnik prejme najnižjo vlogo <strong>USER</strong> (S-07). Uporabljajte samo
          izmišljene osebne podatke (S-25).
        </p>

        {submitError ? (
          <p role="alert" className="form-error">
            {submitError}
          </p>
        ) : null}

        <form onSubmit={onSubmit} noValidate className="form-stack">
          <div className="field">
            <label htmlFor="register-email">E-poštni naslov</label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p id="register-email-error" className="field-error">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="register-password">Geslo</label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={
                errors.password ? 'register-password-error' : 'register-password-hint'
              }
              {...register('password')}
            />
            <p id="register-password-hint" className="field-hint">
              Geslo mora imeti od 8 do 72 znakov.
            </p>
            {errors.password ? (
              <p id="register-password-error" className="field-error">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <button type="submit" className="btn" disabled={isSubmitting}>
            {isSubmitting ? 'Registracija ...' : 'Registriraj se'}
          </button>
        </form>

        <p className="form-footer">
          Že imate račun? <Link to="/login">Prijavite se</Link>
        </p>
      </div>
    </section>
  );
}
