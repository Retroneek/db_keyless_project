import VehicleCard from './VehicleCard';

function VehicleGrid({ vehicles, onReserve }) {
  return (
    <div className="vehicle-results">
      <div className="vehicle-count" aria-live="polite">
        {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'}
      </div>
      {vehicles.length === 0 ? (
        <p className="vehicle-empty">No vehicles found matching your criteria.</p>
      ) : (
        <div className="vehicle-grid">
          {vehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} onReserve={onReserve} />
          ))}
        </div>
      )}
    </div>
  );
}

export default VehicleGrid;