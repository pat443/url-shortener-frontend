import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { credentialsSchema, type CredentialsFormValues } from '../schemas/auth';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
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
      await login(values);
      const state = location.state as { from?: string } | null;
      navigate(state?.from ?? '/links', { replace: true });
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    }
  });

  return (
    <section className="narrow" aria-labelledby="login-title">
      <div className="card">
        <h1 id="login-title" className="page-title">
          Prijava
        </h1>
        <p className="muted">
          Prijavite se za upravljanje kratkih povezav in ogled statistike. Uporabljajte samo
          izmišljene podatke (študentski projekt).
        </p>

        {submitError ? (
          <p role="alert" className="form-error">
            {submitError}
          </p>
        ) : null}

        <form onSubmit={onSubmit} noValidate className="form-stack">
          <div className="field">
            <label htmlFor="login-email">E-poštni naslov</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p id="login-email-error" className="field-error">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="login-password">Geslo</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              {...register('password')}
            />
            {errors.password ? (
              <p id="login-password-error" className="field-error">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <button type="submit" className="btn" disabled={isSubmitting}>
            {isSubmitting ? 'Prijavljanje ...' : 'Prijavi se'}
          </button>
        </form>

        <p className="form-footer">
          Še nimate računa? <Link to="/register">Registrirajte se</Link>
        </p>
      </div>
    </section>
  );
}
