import { NavLink } from 'react-router-dom';

const SUB_LINKS = [
  { to: '/membership', label: 'Membership Overview', end: true },
  { to: '/membership/join', label: 'Join Guest Club' },
  { to: '/membership/compare', label: 'Compare Pathways' },
  { to: '/membership/owner-register', label: 'Property Owner' },
  { to: '/membership/investor-register', label: 'Investor Program' },
  { to: '/membership/verify', label: 'Verify Card' },
];

export function MembershipSubnav() {
  return (
    <div className="border-b border-stone bg-ivory-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
        {SUB_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'bg-forest text-ivory font-semibold shadow-sm'
                  : 'text-forest hover:bg-ivory-warm'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}
