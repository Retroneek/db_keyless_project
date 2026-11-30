import { useState, useEffect } from 'react';

function ReservePage({ vehicle, onConfirm, onCancel }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Current and upcoming Active bookings for this car: [{ startDate, endDate }]
  const [bookedDates, setBookedDates] = useState([]);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/vehicles/${encodeURIComponent(vehicle.id)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!ignore && data?.bookedDates) setBookedDates(data.bookedDates);
      })
      .catch((err) => console.error('Failed to load booked dates:', err));
    return () => {
      ignore = true;
    };
  }, [vehicle.id]);

  // ISO date strings (YYYY-MM-DD) compare correctly as plain strings.
  // Mirrors the server's rule: ranges that share any day conflict.
  const clash =
    startDate && endDate
      ? bookedDates.find((b) => startDate <= b.endDate && endDate >= b.startDate)
      : null;

  // Calculate rental days (minimum 1 day when start and end are the same date)
  const calculateDays = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return diff < 0 ? -1 : Math.max(1, diff);
  };

  const days = calculateDays();
  const totalPrice = days > 0 ? days * vehicle.pricePerDay : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      setError('Please select both a pick-up date and a return date.');
      return;
    }

    if (days < 0) {
      setError('Return date must be on or after the pick-up date.');
      return;
    }

    if (clash) {
      setError(`This car is already booked from ${clash.startDate} to ${clash.endDate}.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      // On success the parent navigates away, so state only needs resetting on failure.
      await onConfirm({ startDate, endDate });
    } catch (err) {
      setError(err.message || 'Could not complete the reservation. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '500px' }}>
      <button
        onClick={onCancel}
        style={{ marginBottom: '20px', padding: '6px 12px', cursor: 'pointer' }}
      >
        ← Back to Vehicles
      </button>

      <h1>Reserve Vehicle</h1>

      <div style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '20px' }}>
        <h2 style={{ margin: '0 0 8px 0' }}>
          {vehicle.year} {vehicle.make} {vehicle.model}
        </h2>
        <div style={{ color: '#555', marginBottom: '8px' }}>
          Plate #: {vehicle.licensePlate} | ID: {vehicle.id}
        </div>
        <div>
          <strong>${vehicle.pricePerDay}</strong>/day
        </div>
        {bookedDates.length > 0 && (
          <div style={{ marginTop: '10px', fontSize: '14px', color: '#555' }}>
            <strong>Already booked:</strong>
            <ul style={{ margin: '4px 0 0 0', paddingLeft: '20px' }}>
              {bookedDates.map((b) => (
                <li key={`${b.startDate}-${b.endDate}`}>
                  {b.startDate} to {b.endDate}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Pick-up Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Return Date
          </label>
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>

        {error && (
          <div role="alert" style={{ color: 'red', fontSize: '14px' }}>{error}</div>
        )}

        {days > 0 && (
          <div style={{ padding: '12px', backgroundColor: '#f5f5f5', border: '1px solid #ccc' }}>
            <div>Duration: <strong>{days} day{days !== 1 ? 's' : ''}</strong></div>
            <div>Total Estimated Cost: <strong>${totalPrice.toFixed(2)}</strong></div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '10px 20px',
              backgroundColor: '#222',
              color: '#fff',
              border: 'none',
              cursor: submitting ? 'wait' : 'pointer',
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? 'Reserving…' : 'Confirm Reservation'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: '10px 20px', cursor: 'pointer' }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default ReservePage;