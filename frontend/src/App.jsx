import { useState, useEffect } from 'react';
import Navbar from './NavigationBar';
import VehicleFilters from './VehicleFilters';
import VehicleGrid from './VehicleGrid';
import ReservePage from './ReservePage';
import './App.css';

// Demo customer seeded by db/mock_data.sql; replace once there is a login.
const CUSTOMER_ID = 'CUST-001';

// fetch() wrapper: parses JSON and turns API error bodies ({ error: "..." }) into thrown Errors.
async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || `Request failed (HTTP ${response.status})`);
  }
  return body;
}

function App() {
  const [activePage, setActivePage] = useState('find');
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState('');

  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedMakes, setSelectedMakes] = useState([]);
  const [yearFilter, setYearFilter] = useState('');

  const loadVehicles = () =>
    api('/api/vehicles')
      .then(setVehicles)
      .catch((error) => console.error('Failed to load vehicles:', error));

  const loadBookings = () => {
    setBookingsLoading(true);
    setBookingsError('');
    return api(`/api/customers/${CUSTOMER_ID}/bookings`)
      .then(setBookings)
      .catch((error) => setBookingsError(error.message))
      .finally(() => setBookingsLoading(false));
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  // Navigate between pages; re-fetch bookings each time My Bookings is opened
  // so it always reflects the database.
  const goToPage = (page) => {
    setActivePage(page);
    if (page === 'bookings') loadBookings();
  };

  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesAvailability = availableOnly ? vehicle.availability === 'Available' : true;
    const matchesMake = selectedMakes.length > 0 ? selectedMakes.includes(vehicle.make) : true;
    const matchesYear = yearFilter ? vehicle.year.toString() === yearFilter : true;

    return matchesAvailability && matchesMake && matchesYear;
  });

  const handleStartReserve = (vehicle) => {
    setSelectedVehicle(vehicle);
    setActivePage('reserve');
  };

  // Throws on failure so ReservePage can show the server's message (e.g. a date clash).
  const handleConfirmBooking = async ({ startDate, endDate }) => {
    await api('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: CUSTOMER_ID,
        vehicleId: selectedVehicle.id,
        startDate,
        endDate,
      }),
    });

    setSelectedVehicle(null);
    goToPage('bookings');
    loadVehicles();
  };

  const handleCancelReserve = () => {
    setSelectedVehicle(null);
    setActivePage('find');
  };

  return (
    <>
      <Navbar activePage={activePage} setActivePage={goToPage} />

      <main className="app-content">
        {activePage === 'find' && (
          <>
            <header className="page-heading">
              <h1>Find a Car</h1>
              <p>Search available vehicles, compare options and reserve a car for your trip.</p>
            </header>

            <div className="catalog-layout">
              <VehicleFilters
                availableOnly={availableOnly}
                setAvailableOnly={setAvailableOnly}
                selectedMakes={selectedMakes}
                setSelectedMakes={setSelectedMakes}
                yearFilter={yearFilter}
                setYearFilter={setYearFilter}
              />
              <VehicleGrid
                vehicles={filteredVehicles}
                onReserve={handleStartReserve}
              />
            </div>
          </>
        )}

        {activePage === 'reserve' && selectedVehicle && (
          <ReservePage
            vehicle={selectedVehicle}
            onConfirm={handleConfirmBooking}
            onCancel={handleCancelReserve}
          />
        )}

        {activePage === 'bookings' && (
          <>
            <header className="page-heading">
              <h1>My Bookings</h1>
              <p>Find your reservations, review rental dates and track payments.</p>
            </header>

            {bookingsError ? (
              <p className="vehicle-empty" role="alert">
                Couldn't load your bookings: {bookingsError}{' '}
                <button type="button" className="button button--secondary" onClick={loadBookings}>
                  Retry
                </button>
              </p>
            ) : bookingsLoading && bookings.length === 0 ? (
              <p className="vehicle-empty">Loading bookings…</p>
            ) : bookings.length === 0 ? (
              <p className="vehicle-empty">
                No bookings yet. Reserve a vehicle from Find a Car to see it here.
              </p>
            ) : (
              <div className="booking-list">
                {bookings.map((booking) => (
                  <article key={booking.bookingNumber} className="booking-card">
                    <div className="vehicle-card-heading">
                      <h2 className="vehicle-title">
                        Booking #{booking.bookingNumber} — {booking.vehicle.year} {booking.vehicle.make} {booking.vehicle.model}
                      </h2>
                      <span className="vehicle-status" data-status={booking.status}>
                        {booking.status}
                      </span>
                    </div>
                    <p className="vehicle-plate">
                      Plate #: {booking.vehicle.licensePlate} · Vehicle ID: {booking.vehicle.id}
                    </p>
                    <p className="booking-dates">
                      Pick-up: {booking.startDate} · Return: {booking.endDate}
                    </p>
                    <div className="vehicle-card-footer">
                      <p className="vehicle-price">
                        Total:{' '}
                        <strong>
                          {booking.totalPrice != null ? `$${booking.totalPrice.toFixed(2)}` : '—'}
                        </strong>
                      </p>
                      {booking.paymentStatus && (
                        <span className="vehicle-status" data-status={booking.paymentStatus}>
                          Payment: {booking.paymentStatus}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {activePage === 'account' && (
          <header className="page-heading">
            <h1>Account</h1>
            <p>Your personal information and driver details.</p>
          </header>
        )}
      </main>
    </>
  );
}

export default App;