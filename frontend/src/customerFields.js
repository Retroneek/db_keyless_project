// Customer form fields, shared by the Account page and the Create account form.
// maxLength values match db/schema.sql.
export const CUSTOMER_FIELDS = [
  { name: 'firstName', label: 'First name', maxLength: 100, autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', maxLength: 100, autoComplete: 'family-name' },
  { name: 'phoneNumber', label: 'Phone number', maxLength: 20, autoComplete: 'tel', type: 'tel' },
  { name: 'driversLicenseNumber', label: "Driver's license number", maxLength: 50 },
];

export const emptyCustomerForm = () =>
  Object.fromEntries(CUSTOMER_FIELDS.map(({ name }) => [name, '']));

// Returns an error message for the first blank field, or '' if all are filled in.
export function findMissingField(form) {
  const missing = CUSTOMER_FIELDS.find(({ name }) => !form[name]?.trim());
  return missing ? `${missing.label} is required.` : '';
}
