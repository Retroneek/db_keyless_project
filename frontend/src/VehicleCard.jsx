function VehicleCard({ vehicle, onReserve }) {
  const isAvailable = vehicle.availability === 'Available';

  return (
    <article className="vehicle-card">
      <div>
        <div className="vehicle-card-heading">
          <h2 className="vehicle-title">{vehicle.year} {vehicle.make} {vehicle.model}</h2>
          <span className="vehicle-status" data-status={vehicle.availability}>
            {vehicle.availability}
          </span>
        </div>
        <p className="vehicle-plate">Plate #: {vehicle.licensePlate}</p>
      </div>

      <div className="vehicle-card-footer">
        <p className="vehicle-price">
          <strong>${vehicle.pricePerDay}</strong>/day
        </p>
        <button
          className="button button--primary"
          type="button"
          onClick={() => onReserve(vehicle)}
          disabled={!isAvailable}
        >
          {isAvailable ? 'Reserve' : 'Unavailable'}
        </button>
      </div>
    </article>
  );
}

export default VehicleCard;