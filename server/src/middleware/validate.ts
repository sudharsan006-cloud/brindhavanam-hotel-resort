import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';

const FIELD_LABELS: Record<string, string> = {
  fullName: 'Full Name',
  fullOrOrgName: 'Full Name / Organization',
  email: 'Email',
  mobile: 'Mobile Number',
  mobileNumber: 'Mobile Number',
  password: 'Password',
  address: 'Address',
  propertyName: 'Property Name',
  propertyType: 'Property Type',
  propertyLocation: 'Property Location',
  propertyDescription: 'Property Description',
  locationAddress: 'Property Address',
  expectedPrice: 'Expected Nightly Rate',
  numberOfRooms: 'Number of Rooms',
  accommodationCapacity: 'Accommodation Capacity',
  investorType: 'Investor Type',
  preferredInvestmentCategory: 'Preferred Investment Category',
  proposedContributionAmount: 'Proposed Contribution Amount',
  investmentInterest: 'Investment Interest Notes',
  planId: 'Membership Plan',
  targetPlanId: 'Target Upgrade Plan',
  subject: 'Support Subject',
  message: 'Support Message',
};

function labelForField(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      const entries = Object.entries(flat).filter(([, msgs]) => Array.isArray(msgs) && msgs.length > 0);
      const summaryParts = entries.map(([field, msgs]) => `${labelForField(field)}: ${msgs![0]}`);
      res.status(400).json({
        error: summaryParts.length > 0 ? summaryParts.join(' · ') : 'Please review the highlighted fields and try again.',
        details: flat,
        fieldErrors: Object.fromEntries(entries.map(([k, v]) => [k, v![0]])),
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}
