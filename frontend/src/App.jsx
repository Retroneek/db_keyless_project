import { useState, useEffect } from 'react';
import Navbar from './NavigationBar';
import VehicleFilters from './VehicleFilters';
import VehicleGrid from './VehicleGrid';
import ReservePage from './ReservePage';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('find');
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [bookings, setBookings] = useState([]);

  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedMakes, setSelectedMakes] = useState([]);
  const [yearFilter, setYearFilter] = useState('');

  useEffect(() => {
    fetch('/api/vehicles')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => setVehicles(data))
      .catch((error) => console.error("Failed to load vehicles data:", error));
  }, []);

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

  const handleConfirmBooking = ({ startDate, endDate, totalPrice }) => {
    const newBooking = {
      bookingNumber: String(100001 + bookings.length),
      vehicle: selectedVehicle,
      startDate,
      endDate,
      totalPrice,
      status: 'Active',
    };

    setBookings((prev) => [newBooking, ...prev]);

    setVehicles((prev) =>
      prev.map((v) =>
        v.id === selectedVehicle.id ? { ...v, availability: 'Rented' } : v
      )
    );

    setSelectedVehicle(null);
    setActivePage('bookings');
  };

  const handleCancelReserve = () => {
    setSelectedVehicle(null);
    setActivePage('find');
  };

  return (
    <>
      <Navbar activePage={activePage} setActivePage={setActivePage} />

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

            {bookings.length === 0 ? (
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
                        Total: <strong>${booking.totalPrice.toFixed(2)}</strong>
                      </p>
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