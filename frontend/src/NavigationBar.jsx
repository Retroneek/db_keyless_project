function Navbar({ activePage, setActivePage }) {
  const navItems = [
    { id: 'find', label: 'Find a Car' },
    { id: 'bookings', label: 'My Bookings' },
    { id: 'account', label: 'Account' },
  ];

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <strong className="site-name">CarRental</strong>
        <nav className="site-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-button"
              aria-current={activePage === item.id ? 'page' : undefined}
              onClick={() => setActivePage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
