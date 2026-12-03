import { useState, useEffect, useCallback } from 'react';
import { api, postJson } from './api';
import { CUSTOMER_FIELDS, findMissingField } from './customerFields';
import CustomerFieldInputs from './CustomerFieldInputs';

const toForm = (customer) =>
  Object.fromEntries(CUSTOMER_FIELDS.map(({ name }) => [name, customer[name] ?? '']));

function AccountPage({ customerId, onCustomerUpdated }) {
  const [customer, setCustomer] = useState(null);
  const [loadError, setLoadError] = useState('');

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  // Only sets state from the async callbacks, never synchronously.
  const loadCustomer = useCallback(
    () =>
      api(`/api/customers/${encodeURIComponent(customerId)}`)
        .then(setCustomer)
        .catch((err) => setLoadError(err.message)),
    [customerId],
  );

  useEffect(() => {
    loadCustomer();
  }, [loadCustomer]);

  const handleRetry = () => {
    setLoadError('');
    loadCustomer();
  };

  const startEditing = () => {
    setForm(toForm(customer));
    setSaveError('');
    setSavedMessage('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setSaveError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const missing = findMissingField(form);
    if (missing) {
      setSaveError(missing);
      return;
    }

    setSaving(true);
    setSaveError('');
    try {
      const updated = await postJson(
        `/api/customers/${encodeURIComponent(customerId)}`,
        form,
        'PUT',
      );
      setCustomer(updated);
      onCustomerUpdated?.(updated);
      setEditing(false);
      setSavedMessage('Your details have been saved.');
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loadError) {
    return (
      <p className="vehicle-empty" role="alert">
        Couldn't load your account: {loadError}{' '}
        <button type="button" className="button button--secondary" onClick={handleRetry}>
          Retry
        </button>
      </p>
    );
  }

  if (!customer) {
    return <p className="vehicle-empty">Loading account…</p>;
  }

  return (
    <section className="account-card" aria-labelledby="account-card-title">
      <div className="vehicle-card-heading">
        <h2 id="account-card-title" className="vehicle-title">
          {customer.firstName} {customer.lastName}
        </h2>
        <span className="vehicle-status">Customer ID: {customer.id}</span>
      </div>

      {savedMessage && !editing && (
        <p className="account-success" role="status">{savedMessage}</p>
      )}

      {editing ? (
        <form className="account-form" onSubmit={handleSave} noValidate>
          <CustomerFieldInputs
            idPrefix="account"
            form={form}
            onChange={handleChange}
            disabled={saving}
          />

          {saveError && <p className="account-error" role="alert">{saveError}</p>}

          <div className="account-actions">
            <button type="submit" className="button button--primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={cancelEditing}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <dl className="account-details">
            {CUSTOMER_FIELDS.map(({ name, label }) => (
              <div key={name} className="account-detail">
                <dt>{label}</dt>
                <dd>{customer[name]}</dd>
              </div>
            ))}
          </dl>
          <div className="account-actions">
            <button type="button" className="button button--primary" onClick={startEditing}>
              Edit details
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default AccountPage;
