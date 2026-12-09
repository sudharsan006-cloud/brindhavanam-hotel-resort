import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  Award,
  BedDouble,
  Building2,
  CalendarCheck,
  ChefHat,
  ClipboardList,
  Compass,
  DollarSign,
  FileBarChart2,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatStakeholderLabel } from '../../utils/formatters';

export interface PortalNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  roles?: string[];
}

const INTERNAL_STAFF_ROLES = [
  'admin',
  'front_office',
  'housekeeping',
  'fb_staff',
  'concierge',
  'finance',
  'marketing',
  'operator',
];

export const GUEST_NAV_ITEMS: PortalNavItem[] = [
  { to: '/guest', label: 'Guest Dashboard', icon: LayoutDashboard, end: true },
  { to: '/guest/membership', label: 'My Membership & Card', icon: Award },
  { to: '/guest/profile', label: 'Guest Profile', icon: UserCheck },
  { to: '/guest/bookings', label: 'My Bookings', icon: CalendarCheck },
  { to: '/guest/services', label: 'My Services', icon: Sparkles },
  { to: '/guest/service-requests', label: 'Service Requests', icon: ClipboardList },
  { to: '/guest/feedback', label: 'Feedback & Reviews', icon: MessageSquare },
  { to: '/guest/loyalty', label: 'Loyalty & Referrals', icon: HeartHandshake },
];

export const MANAGEMENT_NAV_ITEMS: PortalNavItem[] = [
  { to: '/manage', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: INTERNAL_STAFF_ROLES },
  { to: '/manage/memberships', label: 'Memberships Hub', icon: Award, roles: ['admin', 'finance', 'marketing', 'front_office', 'concierge', 'operator'] },
  { to: '/owner/dashboard', label: 'Owner Availability Portal', icon: Building2, roles: ['admin', 'partner_owner'] },
  { to: '/investor/dashboard', label: 'Investor Portal', icon: FileBarChart2, roles: ['admin', 'investor'] },
  { to: '/guest/membership', label: 'My Guest Membership', icon: Sparkles, roles: ['member_standard', 'member_gold', 'member_premium'] },
  { to: '/manage/reservations', label: 'Reservations', icon: CalendarCheck, roles: ['admin', 'front_office', 'operator'] },
  { to: '/manage/rooms', label: 'Rooms', icon: BedDouble, roles: INTERNAL_STAFF_ROLES },
  { to: '/manage/room-categories', label: 'Room Categories', icon: Home, roles: INTERNAL_STAFF_ROLES },
  { to: '/manage/guests', label: 'Guests CRM', icon: Users, roles: ['admin', 'front_office', 'concierge', 'marketing', 'operator'] },
  { to: '/manage/front-office', label: 'Front Office', icon: UserCheck, roles: ['admin', 'front_office', 'operator'] },
  { to: '/manage/housekeeping', label: 'Housekeeping', icon: Sparkles, roles: ['admin', 'housekeeping', 'front_office'] },
  { to: '/manage/maintenance', label: 'Maintenance', icon: Wrench, roles: ['admin', 'housekeeping', 'front_office'] },
  { to: '/manage/fb', label: 'Food & Beverage', icon: ChefHat, roles: ['admin', 'fb_staff'] },
  { to: '/manage/events', label: 'Events & Banquets', icon: Activity, roles: ['admin', 'fb_staff', 'marketing'] },
  { to: '/manage/experiences', label: 'Leisure & Experiences', icon: Compass, roles: ['admin', 'concierge'] },
  { to: '/manage/packages', label: 'Packages', icon: Package, roles: ['admin', 'marketing'] },
  { to: '/manage/ancillary', label: 'Ancillary Services', icon: ClipboardList, roles: ['admin', 'concierge', 'housekeeping'] },
  { to: '/manage/partners', label: 'Partner Properties', icon: Building2, roles: ['admin', 'marketing', 'front_office', 'partner_owner', 'aggregator'] },
  { to: '/manage/owners', label: 'Property Owners', icon: HeartHandshake, roles: ['admin', 'marketing', 'front_office'] },
  { to: '/manage/aggregators', label: 'Aggregators', icon: Users, roles: ['admin', 'marketing'] },
  { to: '/manage/leads', label: 'Leads', icon: ClipboardList, roles: ['admin', 'marketing', 'concierge', 'front_office'] },
  { to: '/manage/feedback', label: 'Feedback', icon: MessageSquare, roles: ['admin', 'concierge', 'marketing'] },
  { to: '/manage/marketing', label: 'Marketing', icon: Megaphone, roles: ['admin', 'marketing'] },
  { to: '/manage/analytics', label: 'Analytics', icon: FileBarChart2, roles: INTERNAL_STAFF_ROLES },
  { to: '/manage/reports', label: 'Financial Reports', icon: DollarSign, roles: ['admin', 'finance', 'investor'] },
  { to: '/manage/staff', label: 'Staff & Roles', icon: Users, roles: ['admin', 'front_office', 'finance'] },
  { to: '/manage/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
];

export function PortalLayout({
  title,
  subtitle,
  navItems,
  children,
}: {
  title: string;
  subtitle: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const heldRoles = new Set([user?.roleCode, ...(user?.roles ?? [])].filter(Boolean));
  const visibleItems = navItems.filter(
    (item) =>
      !item.roles ||
      !user ||
      heldRoles.has('admin') ||
      item.roles.some((r) => heldRoles.has(r))
  );

  const portalLabel = heldRoles.has('partner_owner') && !heldRoles.has('admin')
    ? 'Owner Portal'
    : heldRoles.has('investor') && !heldRoles.has('admin')
    ? 'Investor Portal'
    : navItems === GUEST_NAV_ITEMS
    ? 'Guest Club Portal'
    : 'Operations & Management';

  return (
    <div className="flex min-h-screen bg-charcoal-obsidian text-ivory">
      {/* Sticky full-height sidebar on lg+, clean toggleable drawer on mobile */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}
      <aside
        className={`${
          sidebarOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden lg:sticky lg:top-0 lg:flex lg:h-screen'
        } w-64 shrink-0 flex-col border-r border-gold/15 bg-forest-deep`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-ivory/10 px-5 py-4">
            <Link to="/" className="block">
              <span className="font-serif text-lg font-semibold tracking-[0.12em] text-ivory">
                BRINDHAVANAM
              </span>
              <span className="block font-mono text-[9px] uppercase tracking-[0.22em] text-gold">
                {portalLabel}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded p-1 text-stone lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-gold text-charcoal-obsidian font-semibold'
                        : 'text-stone hover:bg-forest-soft/60 hover:text-ivory'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="shrink-0 border-t border-ivory/10 bg-forest-deep p-4 text-xs">
            <p className="font-medium text-ivory">{user?.fullName}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-gold-light">
              {user?.roleName}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <Link
                to="/"
                className="rounded-lg border border-ivory/15 px-2.5 py-1 text-[11px] text-stone hover:text-ivory"
              >
                Public Site
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-950/50"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-ivory/10 bg-charcoal-obsidian/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-ivory/20 p-2 text-ivory lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-xl font-semibold text-ivory sm:text-2xl">
                {title}
              </h1>
              <p className="truncate text-[11px] text-stone/80">{subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs">
            <Link
              to="/membership"
              className="hidden rounded-full border border-ivory/15 px-3 py-1 text-stone hover:border-gold hover:text-ivory md:inline-block"
            >
              Membership
            </Link>
            <Link
              to="/rooms"
              className="rounded-full border border-ivory/15 px-3 py-1 text-stone hover:border-gold hover:text-ivory"
            >
              Rooms
            </Link>
            <span className="hidden rounded-full border border-gold/30 bg-forest/70 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-gold-light sm:inline-block">
              {formatStakeholderLabel(user?.stakeholderGroup)}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
