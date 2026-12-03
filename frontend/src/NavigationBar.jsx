function Navbar({ activePage, setActivePage, customer, onSignOut }) {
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
        <div className="site-user">
          {customer ? (
            <>
              <span className="site-user-name">Hi, {customer.firstName}</span>
              <button type="button" className="nav-button site-user-button" onClick={onSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="nav-button site-user-button"
              aria-current={activePage === 'signin' ? 'page' : undefined}
              onClick={() => setActivePage('signin')}
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
