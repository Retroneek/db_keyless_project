const MAKES = ['Chevrolet', 'Ford', 'Honda', 'Jeep', 'Tesla', 'Toyota'];

function VehicleFilters({
  availableOnly, setAvailableOnly,
  selectedMakes, setSelectedMakes,
  yearFilter, setYearFilter
}) {
  const handleMakeChange = (make) => {
    setSelectedMakes(prev =>
      prev.includes(make) ? prev.filter(m => m !== make) : [...prev, make]
    );
  };

  const handleClearFilters = () => {
    setAvailableOnly(false);
    setSelectedMakes([]);
    setYearFilter('');
  };

  const hasActiveFilters = availableOnly || selectedMakes.length > 0 || yearFilter !== '';

  return (
    <aside className="filter-panel" aria-labelledby="filter-title">
      <h2 id="filter-title">Filters</h2>

      <fieldset className="filter-group">
        <legend className="filter-group-title">Availability</legend>
        <label className="filter-option">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          Available only
        </label>
      </fieldset>

      <fieldset className="filter-group">
        <legend className="filter-group-title">Make</legend>
        <div className="filter-makes">
          {MAKES.map(make => (
            <label key={make} className="filter-option">
              <input
                type="checkbox"
                checked={selectedMakes.includes(make)}
                onChange={() => handleMakeChange(make)}
              />
              {make}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="filter-group">
        <label className="filter-group-title" htmlFor="vehicle-year">Year</label>
        <input
          id="vehicle-year"
          className="filter-year"
          type="text"
          inputMode="numeric"
          placeholder="Any year"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
        />
      </div>

      <button
        className="button button--secondary filter-clear"
        type="button"
        onClick={handleClearFilters}
        disabled={!hasActiveFilters}
      >
        Clear Filter
      </button>
    </aside>
  );
}

export default VehicleFilters;
