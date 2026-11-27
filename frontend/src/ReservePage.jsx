import { useState } from 'react';

function ReservePage({ vehicle, onConfirm, onCancel }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');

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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      setError('Please select both a pick-up date and a return date.');
      return;
    }

    if (days < 0) {
      setError('Return date must be on or after the pick-up date.');
      return;
    }

    setError('');
    onConfirm({ startDate, endDate, days, totalPrice });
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
          <div style={{ color: 'red', fontSize: '14px' }}>{error}</div>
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
            style={{
              padding: '10px 20px',
              backgroundColor: '#222',
              color: '#fff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Confirm Reservation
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