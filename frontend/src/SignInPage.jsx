import { useState } from 'react';
import { postJson } from './api';
import { emptyCustomerForm, findMissingField } from './customerFields';
import CustomerFieldInputs from './CustomerFieldInputs';

// Demo customer from db/mock_data.sql, shown as a hint for class demos.
const DEMO_LOGIN = { driversLicenseNumber: 'VA-T12345678', lastName: 'Morgan' };

function SignInPage({ reason, onSignedIn }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [signInForm, setSignInForm] = useState({ driversLicenseNumber: '', lastName: '' });
  const [registerForm, setRegisterForm] = useState(emptyCustomerForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  const handleSignInChange = (e) => {
    const { name, value } = e.target;
    setSignInForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setRegisterForm((prev) => ({ ...prev, [name]: value }));
  };

  // Shared submit flow: validate, call the API, hand the customer to the app.
  const submit = async (e, validationError, request) => {
    e.preventDefault();
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const customer = await request();
      onSignedIn(customer); // the app swaps this page out, so no state reset needed
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const handleSignIn = (e) =>
    submit(
      e,
      !signInForm.driversLicenseNumber.trim() || !signInForm.lastName.trim()
        ? "Please enter your driver's license number and last name."
        : '',
      () => postJson('/api/sign-in', signInForm),
    );

  const handleRegister = (e) =>
    submit(e, findMissingField(registerForm), () => postJson('/api/customers', registerForm));

  return (
    <>
      <header className="page-heading">
        <h1>{mode === 'signin' ? 'Sign in' : 'Create an account'}</h1>
        <p>{reason || 'Sign in to reserve cars and manage your bookings.'}</p>
      </header>

      <section className="account-card">
        <div className="signin-tabs" role="tablist" aria-label="Sign in or create an account">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className="nav-button signin-tab"
            onClick={() => switchMode('signin')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className="nav-button signin-tab"
            onClick={() => switchMode('register')}
          >
            Create account
          </button>
        </div>

        {mode === 'signin' ? (
          <form className="account-form" onSubmit={handleSignIn} noValidate>
            <div className="account-field">
              <label htmlFor="signin-license">Driver's license number</label>
              <input
                id="signin-license"
                className="filter-year"
                name="driversLicenseNumber"
                value={signInForm.driversLicenseNumber}
                maxLength={50}
                onChange={handleSignInChange}
                disabled={submitting}
                required
              />
            </div>
            <div className="account-field">
              <label htmlFor="signin-lastname">Last name</label>
              <input
                id="signin-lastname"
                className="filter-year"
                name="lastName"
                value={signInForm.lastName}
                maxLength={100}
                autoComplete="family-name"
                onChange={handleSignInChange}
                disabled={submitting}
                required
              />
            </div>

            {error && <p className="account-error" role="alert">{error}</p>}

            <div className="account-actions">
              <button type="submit" className="button button--primary" disabled={submitting}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setSignInForm(DEMO_LOGIN)}
                disabled={submitting}
              >
                Use demo account
              </button>
            </div>
            <p className="signin-hint">
              Demo account: license <code>{DEMO_LOGIN.driversLicenseNumber}</code>, last name{' '}
              <code>{DEMO_LOGIN.lastName}</code>.
            </p>
          </form>
        ) : (
          <form className="account-form" onSubmit={handleRegister} noValidate>
            <CustomerFieldInputs
              idPrefix="register"
              form={registerForm}
              onChange={handleRegisterChange}
              disabled={submitting}
            />

            {error && <p className="account-error" role="alert">{error}</p>}

            <div className="account-actions">
              <button type="submit" className="button button--primary" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}

export default SignInPage;
