import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShieldCheck, UserCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PRIMARY_LINKS = [
  { to: '/rooms', label: 'Rooms' },
  { to: '/dining', label: 'Dining' },
  { to: '/events', label: 'Events' },
  { to: '/experiences', label: 'Experiences' },
  { to: '/packages', label: 'Packages' },
  { to: '/partner-properties', label: 'Partner Network' },
  { to: '/about', label: 'About' },
];

export function PublicNavbar({ transparent = false }: { transparent?: boolean }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const isStaff =
    user &&
    [
      'admin',
      'front_office',
      'housekeeping',
      'fb_staff',
      'concierge',
      'finance',
      'marketing',
      'investor',
    ].includes(user.roleCode);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors ${
        transparent
          ? 'border-b border-ivory/10 bg-charcoal-obsidian/65 backdrop-blur-md'
          : 'border-b border-ivory/10 bg-charcoal-obsidian/92 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="group flex flex-col">
          <span className="font-serif text-xl font-semibold tracking-[0.14em] text-ivory group-hover:text-gold-light sm:text-2xl">
            BRINDHAVANAM
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.34em] text-gold">
            Hotel &amp; Resort
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {PRIMARY_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-xs font-medium uppercase tracking-[0.14em] transition ${
                  isActive ? 'text-gold-light' : 'text-stone hover:text-ivory'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <Link
                to="/guest"
                className="inline-flex items-center gap-1.5 rounded-full border border-ivory/20 px-3.5 py-1.5 text-xs font-medium text-ivory hover:border-gold hover:text-gold-light"
              >
                <UserCircle className="h-3.5 w-3.5" />
                <span>Guest Portal</span>
              </Link>
              {isStaff && (
                <Link
                  to="/manage"
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-gold-light border border-gold/40 hover:bg-forest-soft"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Management</span>
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                className="rounded-full px-3 py-1.5 text-xs text-stone hover:text-ivory"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/partner-register"
                className="rounded-full border border-ivory/20 px-3.5 py-1.5 text-xs font-medium text-stone hover:border-gold hover:text-ivory"
              >
                List Property
              </Link>
              <Link
                to="/login"
                className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
              >
                Portal Login
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-ivory/20 p-2 text-ivory lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ivory/10 bg-charcoal-obsidian px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2">
            {PRIMARY_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-ivory hover:bg-forest/50"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/destinations"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-ivory hover:bg-forest/50"
            >
              Destinations
            </Link>
            <Link
              to="/enquiry"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-ivory hover:bg-forest/50"
            >
              Guest Enquiry
            </Link>
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-ivory hover:bg-forest/50"
            >
              Contact Us
            </Link>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-ivory/10 pt-3">
              {user ? (
                <>
                  <Link
                    to="/guest"
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-gold/40 px-4 py-1.5 text-xs text-gold-light"
                  >
                    Guest Portal
                  </Link>
                  {isStaff && (
                    <Link
                      to="/manage"
                      onClick={() => setOpen(false)}
                      className="rounded-full bg-forest px-4 py-1.5 text-xs text-ivory"
                    >
                      Management Portal
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setOpen(false);
                    }}
                    className="rounded-full border border-ivory/20 px-4 py-1.5 text-xs text-stone"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-charcoal-obsidian"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-ivory/20 px-4 py-1.5 text-xs text-ivory"
                  >
                    Register
                  </Link>
                  <Link
                    to="/partner-register"
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-gold/40 px-4 py-1.5 text-xs text-gold-light"
                  >
                    Partner Registration
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
