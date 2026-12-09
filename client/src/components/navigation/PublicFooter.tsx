import { Link } from 'react-router-dom';

export function PublicFooter() {
  return (
    <footer className="border-t border-gold/20 bg-charcoal-obsidian text-stone">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <p className="font-serif text-2xl font-semibold tracking-[0.12em] text-ivory">
              BRINDHAVANAM
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-gold">
              Hotel &amp; Resort
            </p>
            <p className="mt-4 text-sm italic text-gold-light">
              “Delivering Memorable Stays, Creating Lifetime Relationships.”
            </p>
            <p className="mt-3 text-xs leading-relaxed text-stone/80">
              Complete hospitality operations, partner property network, and guest
              experience platform.
            </p>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              Hospitality Pillars
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/rooms" className="hover:text-ivory">Rooms &amp; Accommodation</Link></li>
              <li><Link to="/dining" className="hover:text-ivory">Food &amp; Beverage</Link></li>
              <li><Link to="/menu" className="hover:text-ivory">Restaurant &amp; Menu</Link></li>
              <li><Link to="/events" className="hover:text-ivory">Events &amp; Banquets</Link></li>
              <li><Link to="/experiences" className="hover:text-ivory">Leisure &amp; Experiences</Link></li>
              <li><Link to="/packages" className="hover:text-ivory">Packages &amp; Offers</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              Network &amp; Portals
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/membership" className="hover:text-ivory">Brindhavanam Membership</Link></li>
              <li><Link to="/membership/compare" className="hover:text-ivory">Compare Pathways</Link></li>
              <li><Link to="/membership/owner-register" className="hover:text-ivory">Owner Membership</Link></li>
              <li><Link to="/membership/investor-register" className="hover:text-ivory">Investor Program</Link></li>
              <li><Link to="/membership/verify" className="hover:text-ivory">Verify Member Card</Link></li>
              <li><Link to="/partner-properties" className="hover:text-ivory">Partner Properties</Link></li>
              <li><Link to="/guest" className="hover:text-ivory">Guest Portal</Link></li>
              <li><Link to="/manage" className="hover:text-ivory">Management &amp; BI Portal</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              Concierge &amp; Governance
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-ivory">About Brindhavanam</Link></li>
              <li><Link to="/enquiry" className="hover:text-ivory">Guest Enquiry</Link></li>
              <li><Link to="/contact" className="hover:text-ivory">Contact Us</Link></li>
              <li><Link to="/faq" className="hover:text-ivory">FAQ &amp; Policies</Link></li>
              <li><Link to="/privacy" className="hover:text-ivory">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-ivory">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-ivory/10 pt-6 text-xs text-stone/70 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Brindhavanam Hotel &amp; Resort. Built on
            Warm Hospitality, Quality &amp; Comfort, and Sustainable Operations.
          </p>
          <p className="font-mono text-[11px]">
            3D Scene: Conceptual Architectural Visualization
          </p>
        </div>
      </div>
    </footer>
  );
}
