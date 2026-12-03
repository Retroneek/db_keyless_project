import { CUSTOMER_FIELDS } from './customerFields';

// Renders the inputs for a customer form (used inside a <form>).
function CustomerFieldInputs({ idPrefix, form, onChange, disabled }) {
  return CUSTOMER_FIELDS.map(({ name, label, maxLength, autoComplete, type }) => (
    <div key={name} className="account-field">
      <label htmlFor={`${idPrefix}-${name}`}>{label}</label>
      <input
        id={`${idPrefix}-${name}`}
        className="filter-year"
        name={name}
        type={type || 'text'}
        value={form[name] ?? ''}
        maxLength={maxLength}
        autoComplete={autoComplete}
        onChange={onChange}
        disabled={disabled}
        required
      />
    </div>
  ));
}

export default CustomerFieldInputs;
