import { useState, useEffect } from 'react';
import Navbar from './NavigationBar';
import VehicleFilters from './VehicleFilters';
import VehicleGrid from './VehicleGrid';
import ReservePage from './ReservePage';
import AccountPage from './AccountPage';
import SignInPage from './SignInPage';
import { api, postJson, getSavedCustomerId, saveCustomerId } from './api';
import './App.css';

// Pages that need a signed-in customer; signed-out visitors see the sign-in form instead.
const SIGNED_IN_PAGES = ['reserve', 'bookings', 'account'];

function App() {
  const [activePage, setActivePage] = useState('find');
  const [customer, setCustomer] = useState(null);
  // True while checking that a customer remembered from a previous visit still exists.
  const [restoring, setRestoring] = useState(() => Boolean(getSavedCustomerId()));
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

  const loadBookings = (customerId) => {
    setBookingsLoading(true);
    setBookingsError('');
    return api(`/api/customers/${encodeURIComponent(customerId)}/bookings`)
      .then(setBookings)
      .catch((error) => setBookingsError(error.message))
      .finally(() => setBookingsLoading(false));
  };

  useEffect(() => {
    loadVehicles();

    // Restore the signed-in customer from a previous visit.
    const savedId = getSavedCustomerId();
    if (!savedId) return;
    api(`/api/customers/${encodeURIComponent(savedId)}`)
      .then(setCustomer)
      .catch((error) => {
        // Only forget the customer if they no longer exist (e.g. the database was reset);
        // a network error just means "not signed in this time".
        if (error.status === 404) saveCustomerId(null);
      })
      .finally(() => setRestoring(false));
  }, []);

  // Navigate between pages; re-fetch bookings each time My Bookings is opened
  // so it always reflects the database.
  const goToPage = (page) => {
    setActivePage(page);
    if (page === 'bookings' && customer) loadBookings(customer.id);
  };

  const handleSignedIn = (signedInCustomer) => {
    setCustomer(signedInCustomer);
    saveCustomerId(signedInCustomer.id);
    // Stay on the page that asked for sign-in (reserve, bookings, account);
    // the standalone Sign in page goes back to Find a Car.
    if (activePage === 'signin') setActivePage('find');
    if (activePage === 'bookings') loadBookings(signedInCustomer.id);
  };

  const handleSignOut = () => {
    setCustomer(null);
    saveCustomerId(null);
    setBookings([]);
    setSelectedVehicle(null);
    setActivePage('find');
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
    await postJson('/api/bookings', {
      customerId: customer.id,
      vehicleId: selectedVehicle.id,
      startDate,
      endDate,
    });

    setSelectedVehicle(null);
    goToPage('bookings');
    loadVehicles();
  };

  const handleCancelReserve = () => {
    setSelectedVehicle(null);
    setActivePage('find');
  };

  // Show the sign-in form in place of a page that needs a customer (or the Sign in page itself).
  const needsSignIn =
    !customer && (activePage === 'signin' || SIGNED_IN_PAGES.includes(activePage));
  const signInReason = {
    reserve: selectedVehicle &&
      `Sign in to reserve the ${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}.`,
    bookings: 'Sign in to see your bookings.',
    account: 'Sign in to view and edit your account.',
  }[activePage];

  // Signed-in pages render only once a customer is available.
  const showPage = (page) => activePage === page && (!SIGNED_IN_PAGES.includes(page) || customer);

  return (
    <>
      <Navbar
        activePage={activePage}
        setActivePage={goToPage}
        customer={customer}
        onSignOut={handleSignOut}
      />

      <main className="app-content">
        {needsSignIn && restoring && <p className="vehicle-empty">Loading…</p>}

        {needsSignIn && !restoring && (
          <SignInPage
            key={activePage}
            reason={signInReason}
            onSignedIn={handleSignedIn}
          />
        )}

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

        {showPage('reserve') && selectedVehicle && (
          <ReservePage
            vehicle={selectedVehicle}
            onConfirm={handleConfirmBooking}
            onCancel={handleCancelReserve}
          />
        )}

        {showPage('bookings') && (
          <>
            <header className="page-heading">
              <h1>My Bookings</h1>
              <p>Find your reservations, review rental dates and track payments.</p>
            </header>

            {bookingsError ? (
              <p className="vehicle-empty" role="alert">
                Couldn't load your bookings: {bookingsError}{' '}
                <button type="button" className="button button--secondary" onClick={() => loadBookings(customer.id)}>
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

        {showPage('account') && (
          <>
            <header className="page-heading">
              <h1>Account</h1>
              <p>Your personal information and driver details.</p>
            </header>
            <AccountPage
              key={customer.id}
              customerId={customer.id}
              onCustomerUpdated={setCustomer}
            />
          </>
        )}
      </main>
    </>
  );
}

export default App;