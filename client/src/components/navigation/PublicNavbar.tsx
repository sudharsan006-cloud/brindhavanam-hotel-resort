import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, ShieldCheck, UserCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PRIMARY_LINKS = [
  { to: '/rooms', label: 'Rooms' },
  { to: '/dining', label: 'Dining' },
  { to: '/events', label: 'Events' },
  { to: '/experiences', label: 'Experiences' },
  { to: '/packages', label: 'Packages' },
  { to: '/membership', label: 'Membership' },
  { to: '/partner-properties', label: 'Partners' },
  { to: '/about', label: 'About' },
];

export function PublicNavbar({ transparent = false }: { transparent?: boolean }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);

  const heldRoles = new Set([user?.roleCode, ...(user?.roles ?? [])].filter(Boolean));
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
      'operator',
    ].some((r) => heldRoles.has(r));
  const isOwner = user && (heldRoles.has('partner_owner') || heldRoles.has('admin'));
  const isInvestor = user && (heldRoles.has('investor') || heldRoles.has('admin'));

  const primaryPortal = isStaff
    ? { to: '/manage', label: 'Management' }
    : isOwner
    ? { to: '/owner/dashboard', label: 'Owner Portal' }
    : isInvestor
    ? { to: '/investor/dashboard', label: 'Investor Portal' }
    : { to: '/guest/membership', label: 'Guest Club' };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors ${
        transparent
          ? 'border-b border-ivory/10 bg-charcoal-obsidian/70 backdrop-blur-md'
          : 'border-b border-ivory/15 bg-charcoal-obsidian/95 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="group flex shrink-0 flex-col whitespace-nowrap">
          <span className="font-serif text-lg font-semibold tracking-[0.12em] text-ivory group-hover:text-gold-light xl:text-2xl">
            BRINDHAVANAM
          </span>
          <span className="font-mono text-[8px] uppercase tracking-[0.28em] text-gold xl:text-[9px]">
            Hotel &amp; Resort
          </span>
        </Link>

        <nav className="hidden items-center gap-2.5 lg:flex xl:gap-5">
          {PRIMARY_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.09em] transition xl:text-[11px] xl:tracking-[0.12em] ${
                  isActive ? 'text-gold-light' : 'text-stone hover:text-ivory'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="relative hidden shrink-0 items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link
                to={primaryPortal.to}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-forest px-3 py-1.5 text-xs font-medium text-gold-light border border-gold/40 hover:bg-forest-soft"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{primaryPortal.label}</span>
              </Link>
              <button
                type="button"
                onClick={() => setPortalMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-ivory/20 px-3 py-1.5 text-xs text-ivory hover:border-gold"
              >
                <UserCircle className="h-3.5 w-3.5 text-gold" />
                <span>Portals</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {portalMenuOpen && (
                <div
                  onMouseLeave={() => setPortalMenuOpen(false)}
                  className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-gold/30 bg-charcoal-obsidian p-2 text-xs shadow-2xl"
                >
                  <div className="border-b border-ivory/10 px-3 py-2">
                    <p className="font-semibold text-ivory">{user.fullName}</p>
                    <p className="font-mono text-[10px] text-gold">{user.roleName}</p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <Link to="/guest" onClick={() => setPortalMenuOpen(false)} className="block rounded-lg px-3 py-1.5 text-stone hover:bg-forest/50 hover:text-ivory">
                      Guest Portal
                    </Link>
                    <Link to="/guest/membership" onClick={() => setPortalMenuOpen(false)} className="block rounded-lg px-3 py-1.5 text-stone hover:bg-forest/50 hover:text-ivory">
                      My Membership &amp; QR Card
                    </Link>
                    {isOwner && (
                      <Link to="/owner/dashboard" onClick={() => setPortalMenuOpen(false)} className="block rounded-lg px-3 py-1.5 text-stone hover:bg-forest/50 hover:text-ivory">
                        Property Owner Portal
                      </Link>
                    )}
                    {isInvestor && (
                      <Link to="/investor/dashboard" onClick={() => setPortalMenuOpen(false)} className="block rounded-lg px-3 py-1.5 text-stone hover:bg-forest/50 hover:text-ivory">
                        Investor Dashboard
                      </Link>
                    )}
                    {isStaff && (
                      <Link to="/manage/memberships" onClick={() => setPortalMenuOpen(false)} className="block rounded-lg px-3 py-1.5 text-gold-light hover:bg-forest/50">
                        Admin Membership Hub
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPortalMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-left text-rose-300 hover:bg-rose-950/50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <Link
                to="/membership/owner-register"
                className="whitespace-nowrap rounded-full border border-ivory/20 px-3 py-1.5 text-[11px] font-medium text-stone hover:border-gold hover:text-ivory xl:px-3.5 xl:text-xs"
              >
                List Property
              </Link>
              <Link
                to="/login"
                className="whitespace-nowrap rounded-full bg-gold px-3.5 py-1.5 text-[11px] font-semibold text-charcoal-obsidian hover:bg-gold-light xl:px-4 xl:text-xs"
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
            <div className="mt-3 flex flex-wrap gap-2 border-t border-ivory/10 pt-3">
              {user ? (
                <>
                  <Link to="/guest" onClick={() => setOpen(false)} className="rounded-full border border-gold/40 px-4 py-1.5 text-xs text-gold-light">
                    Guest Portal
                  </Link>
                  <Link to="/guest/membership" onClick={() => setOpen(false)} className="rounded-full border border-gold/40 px-4 py-1.5 text-xs text-gold-light">
                    My Card
                  </Link>
                  {isOwner && (
                    <Link to="/owner/dashboard" onClick={() => setOpen(false)} className="rounded-full bg-forest px-4 py-1.5 text-xs text-ivory">
                      Owner Portal
                    </Link>
                  )}
                  {isInvestor && (
                    <Link to="/investor/dashboard" onClick={() => setOpen(false)} className="rounded-full bg-forest px-4 py-1.5 text-xs text-ivory">
                      Investor Portal
                    </Link>
                  )}
                  {isStaff && (
                    <Link to="/manage" onClick={() => setOpen(false)} className="rounded-full bg-forest px-4 py-1.5 text-xs text-ivory">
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
                  <Link to="/login" onClick={() => setOpen(false)} className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-charcoal-obsidian">
                    Login
                  </Link>
                  <Link to="/membership/join" onClick={() => setOpen(false)} className="rounded-full border border-gold/40 px-4 py-1.5 text-xs text-gold-light">
                    Join Guest Club
                  </Link>
                  <Link to="/membership/owner-register" onClick={() => setOpen(false)} className="rounded-full border border-ivory/20 px-4 py-1.5 text-xs text-ivory">
                    Register Property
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
