const SERVICE_LABELS: Record<string, string> = {
  all: 'All Eligible Services',
  room_accommodation: 'Room Accommodation',
  food_beverage: 'Food & Beverage Dining',
  leisure_experiences: 'Spa & Leisure Experiences',
  events_banquets: 'Events & Banquets',
  packages: 'Packages & Escapes',
  packages_partnerships: 'Packages & Partnerships',
  ancillary: 'Ancillary Services',
  ancillary_services: 'Ancillary Services',
  owner_network: 'Property Owner Network',
};

const DOC_TYPE_LABELS: Record<string, string> = {
  title_deed: 'Title Deed',
  tax_receipt: 'Property Tax Receipt',
  noc_fire_safety: 'Fire & Safety NOC',
  identity_kyc: 'Owner Identity KYC',
  bank_mandate: 'Bank Mandate',
  inspection_report: 'Inspection Report',
  other: 'Supporting Document',
};

const STAKEHOLDER_LABELS: Record<string, string> = {
  guests: 'Guest Member',
  partners: 'Property Partner',
  investors: 'Investor Partner',
  employees: 'Hospitality Team',
  suppliers: 'Vendor Partner',
};

export function formatServiceLabel(code?: string | null): string {
  if (!code) return 'General';
  if (SERVICE_LABELS[code]) return SERVICE_LABELS[code];
  return toTitleLabel(code);
}

export function formatDocType(code?: string | null): string {
  if (!code) return 'Document';
  if (DOC_TYPE_LABELS[code]) return DOC_TYPE_LABELS[code];
  return toTitleLabel(code);
}

export function formatStakeholderLabel(group?: string | null): string {
  if (!group) return 'Member';
  return STAKEHOLDER_LABELS[group.toLowerCase()] || toTitleLabel(group);
}

export function toTitleLabel(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function formatDateClean(val?: string | null): string {
  if (!val) return 'Pending';
  return String(val).slice(0, 10);
}
