import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Public Pages (20)
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { RoomsPage } from './pages/public/RoomsPage';
import { RoomDetailPage } from './pages/public/RoomDetailPage';
import { FoodBeveragePage } from './pages/public/FoodBeveragePage';
import { MenuPage } from './pages/public/MenuPage';
import { EventsPage } from './pages/public/EventsPage';
import { VenueDetailPage } from './pages/public/VenueDetailPage';
import { ExperiencesPage } from './pages/public/ExperiencesPage';
import { PackagesPage } from './pages/public/PackagesPage';
import { PartnerPropertiesPage } from './pages/public/PartnerPropertiesPage';
import { DestinationsPage } from './pages/public/DestinationsPage';
import { ContactPage } from './pages/public/ContactPage';
import { EnquiryPage } from './pages/public/EnquiryPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { PartnerRegisterPage } from './pages/public/PartnerRegisterPage';
import { FaqPage } from './pages/public/FaqPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { TermsPage } from './pages/public/TermsPage';
import { MembershipLandingPage } from './pages/public/MembershipLandingPage';
import { MembershipComparisonPage } from './pages/public/MembershipComparisonPage';
import { GuestMembershipRegisterPage } from './pages/public/GuestMembershipRegisterPage';
import { OwnerMembershipRegisterPage } from './pages/public/OwnerMembershipRegisterPage';
import { InvestorRegisterPage } from './pages/public/InvestorRegisterPage';
import { MembershipVerifyPage } from './pages/public/MembershipVerifyPage';

// Guest Portal (9)
import { GuestDashboard } from './pages/guest/GuestDashboard';
import { GuestMembershipDashboard } from './pages/guest/GuestMembershipDashboard';
import { GuestProfile } from './pages/guest/GuestProfile';
import { GuestBookings } from './pages/guest/GuestBookings';
import { GuestBookingDetail } from './pages/guest/GuestBookingDetail';
import { GuestServices } from './pages/guest/GuestServices';
import { GuestServiceRequests } from './pages/guest/GuestServiceRequests';
import { GuestFeedback } from './pages/guest/GuestFeedback';
import { GuestLoyalty } from './pages/guest/GuestLoyalty';

// Owner, Investor & Management Portals
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { InvestorDashboardPage } from './pages/investor/InvestorDashboardPage';
import { MembershipManagementPage } from './pages/management/MembershipManagementPage';
import { ManagementDashboard } from './pages/management/ManagementDashboard';
import { ReservationsManager } from './pages/management/ReservationsManager';
import { RoomsManager } from './pages/management/RoomsManager';
import { FrontOfficeManager } from './pages/management/FrontOfficeManager';
import { HousekeepingMaintenanceManager } from './pages/management/HousekeepingMaintenanceManager';
import { FoodBeverageManager } from './pages/management/FoodBeverageManager';
import { EventsManager } from './pages/management/EventsManager';
import { ExperiencesPackagesAncillaryManager } from './pages/management/ExperiencesPackagesAncillaryManager';
import { PartnersNetworkManager } from './pages/management/PartnersNetworkManager';
import { CrmFeedbackMarketingManager } from './pages/management/CrmFeedbackMarketingManager';
import { AnalyticsFinancialReportsManager } from './pages/management/AnalyticsFinancialReportsManager';
import { StaffSettingsManager } from './pages/management/StaffSettingsManager';

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: string[];
  children: JSX.Element;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-charcoal-obsidian text-sm text-gold-light">
        Loading Brindhavanam portal session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  const heldRoles = new Set([user.roleCode, ...(user.roles ?? [])]);
  if (
    allowedRoles &&
    !heldRoles.has('admin') &&
    !allowedRoles.some((r) => heldRoles.has(r))
  ) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-charcoal-obsidian p-6 text-center text-ivory">
        <h1 className="font-serif text-3xl text-gold-light">Access Restricted</h1>
        <p className="mt-2 max-w-md text-sm text-stone">
          Your role ({user.roleName}) does not have permission to view this department module.
        </p>
        <a href="/" className="mt-4 rounded-full bg-gold px-5 py-2 text-xs font-semibold text-charcoal-obsidian">
          Return to Homepage
        </a>
      </div>
    );
  }
  return children;
}

const INTERNAL_STAFF_ALLOWED = [
  'admin',
  'front_office',
  'housekeeping',
  'fb_staff',
  'concierge',
  'finance',
  'marketing',
  'operator',
];

const MANAGEMENT_ALLOWED = [
  ...INTERNAL_STAFF_ALLOWED,
  'investor',
  'partner_owner',
  'aggregator',
];

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Website (20 Pages) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/rooms/:id" element={<RoomDetailPage />} />
          <Route path="/dining" element={<FoodBeveragePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/venues/:id" element={<VenueDetailPage />} />
          <Route path="/experiences" element={<ExperiencesPage />} />
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/partner-properties" element={<PartnerPropertiesPage />} />
          <Route path="/destinations" element={<DestinationsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/enquiry" element={<EnquiryPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/partner-register" element={<PartnerRegisterPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Brindhavanam Membership Ecosystem Public Routes */}
          <Route path="/membership" element={<MembershipLandingPage />} />
          <Route path="/membership/compare" element={<MembershipComparisonPage />} />
          <Route path="/membership/join" element={<GuestMembershipRegisterPage />} />
          <Route path="/membership/owner-register" element={<OwnerMembershipRegisterPage />} />
          <Route path="/membership/investor-register" element={<InvestorRegisterPage />} />
          <Route path="/membership/verify" element={<MembershipVerifyPage />} />
          <Route path="/membership/verify/:token" element={<MembershipVerifyPage />} />

          {/* Guest Portal (9 Views) */}
          <Route path="/guest" element={<ProtectedRoute><GuestDashboard /></ProtectedRoute>} />
          <Route path="/guest/membership" element={<ProtectedRoute><GuestMembershipDashboard /></ProtectedRoute>} />
          <Route path="/guest/profile" element={<ProtectedRoute><GuestProfile /></ProtectedRoute>} />
          <Route path="/guest/bookings" element={<ProtectedRoute><GuestBookings /></ProtectedRoute>} />
          <Route path="/guest/bookings/:id" element={<ProtectedRoute><GuestBookingDetail /></ProtectedRoute>} />
          <Route path="/guest/services" element={<ProtectedRoute><GuestServices /></ProtectedRoute>} />
          <Route path="/guest/service-requests" element={<ProtectedRoute><GuestServiceRequests /></ProtectedRoute>} />
          <Route path="/guest/feedback" element={<ProtectedRoute><GuestFeedback /></ProtectedRoute>} />
          <Route path="/guest/loyalty" element={<ProtectedRoute><GuestLoyalty /></ProtectedRoute>} />

          {/* Dedicated Owner & Investor Portals */}
          <Route path="/owner/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'partner_owner']}><OwnerDashboardPage /></ProtectedRoute>} />
          <Route path="/investor/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'investor']}><InvestorDashboardPage /></ProtectedRoute>} />

          {/* Management Portal */}
          <Route path="/manage" element={<ProtectedRoute allowedRoles={INTERNAL_STAFF_ALLOWED}><ManagementDashboard /></ProtectedRoute>} />
          <Route path="/manage/memberships" element={<ProtectedRoute allowedRoles={['admin', 'finance', 'marketing', 'front_office', 'concierge', 'operator']}><MembershipManagementPage /></ProtectedRoute>} />
          <Route path="/manage/reservations" element={<ProtectedRoute allowedRoles={['admin', 'front_office', 'operator']}><ReservationsManager /></ProtectedRoute>} />
          <Route path="/manage/rooms" element={<ProtectedRoute allowedRoles={INTERNAL_STAFF_ALLOWED}><RoomsManager mode="rooms" /></ProtectedRoute>} />
          <Route path="/manage/room-categories" element={<ProtectedRoute allowedRoles={INTERNAL_STAFF_ALLOWED}><RoomsManager mode="categories" /></ProtectedRoute>} />
          <Route path="/manage/guests" element={<ProtectedRoute allowedRoles={['admin', 'front_office', 'concierge', 'marketing', 'operator']}><CrmFeedbackMarketingManager mode="guests" /></ProtectedRoute>} />
          <Route path="/manage/front-office" element={<ProtectedRoute allowedRoles={['admin', 'front_office']}><FrontOfficeManager /></ProtectedRoute>} />
          <Route path="/manage/housekeeping" element={<ProtectedRoute allowedRoles={['admin', 'housekeeping', 'front_office']}><HousekeepingMaintenanceManager mode="housekeeping" /></ProtectedRoute>} />
          <Route path="/manage/maintenance" element={<ProtectedRoute allowedRoles={['admin', 'housekeeping', 'front_office']}><HousekeepingMaintenanceManager mode="maintenance" /></ProtectedRoute>} />
          <Route path="/manage/fb" element={<ProtectedRoute allowedRoles={['admin', 'fb_staff']}><FoodBeverageManager /></ProtectedRoute>} />
          <Route path="/manage/events" element={<ProtectedRoute allowedRoles={['admin', 'fb_staff', 'marketing']}><EventsManager /></ProtectedRoute>} />
          <Route path="/manage/experiences" element={<ProtectedRoute allowedRoles={['admin', 'concierge']}><ExperiencesPackagesAncillaryManager mode="experiences" /></ProtectedRoute>} />
          <Route path="/manage/packages" element={<ProtectedRoute allowedRoles={['admin', 'marketing']}><ExperiencesPackagesAncillaryManager mode="packages" /></ProtectedRoute>} />
          <Route path="/manage/ancillary" element={<ProtectedRoute allowedRoles={['admin', 'concierge', 'housekeeping']}><ExperiencesPackagesAncillaryManager mode="ancillary" /></ProtectedRoute>} />
          <Route path="/manage/partners" element={<ProtectedRoute allowedRoles={['admin', 'marketing', 'front_office', 'partner_owner', 'aggregator']}><PartnersNetworkManager mode="partners" /></ProtectedRoute>} />
          <Route path="/manage/owners" element={<ProtectedRoute allowedRoles={['admin', 'marketing', 'front_office']}><PartnersNetworkManager mode="owners" /></ProtectedRoute>} />
          <Route path="/manage/aggregators" element={<ProtectedRoute allowedRoles={['admin', 'marketing']}><PartnersNetworkManager mode="aggregators" /></ProtectedRoute>} />
          <Route path="/manage/leads" element={<ProtectedRoute allowedRoles={['admin', 'marketing', 'concierge', 'front_office']}><CrmFeedbackMarketingManager mode="leads" /></ProtectedRoute>} />
          <Route path="/manage/feedback" element={<ProtectedRoute allowedRoles={['admin', 'concierge', 'marketing']}><CrmFeedbackMarketingManager mode="feedback" /></ProtectedRoute>} />
          <Route path="/manage/marketing" element={<ProtectedRoute allowedRoles={['admin', 'marketing']}><CrmFeedbackMarketingManager mode="marketing" /></ProtectedRoute>} />
          <Route path="/manage/analytics" element={<ProtectedRoute allowedRoles={INTERNAL_STAFF_ALLOWED}><AnalyticsFinancialReportsManager mode="analytics" /></ProtectedRoute>} />
          <Route path="/manage/reports" element={<ProtectedRoute allowedRoles={['admin', 'finance', 'investor']}><AnalyticsFinancialReportsManager mode="reports" /></ProtectedRoute>} />
          <Route path="/manage/staff" element={<ProtectedRoute allowedRoles={['admin', 'front_office', 'finance']}><StaffSettingsManager mode="staff" /></ProtectedRoute>} />
          <Route path="/manage/settings" element={<ProtectedRoute allowedRoles={['admin']}><StaffSettingsManager mode="settings" /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
