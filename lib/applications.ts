export const APPLICATION_STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export interface ApplicationDetails {
  company: string;
  jobTitle: string;
  jobUrl: string;
  applicationStatus: ApplicationStatus;
  // A calendar day such as "2026-12-29", or empty.
  appliedOn: string;
  notes: string;
}

const MAX_LENGTHS = { company: 200, jobTitle: 200, jobUrl: 2000, appliedOn: 10, notes: 5000 };
const FOLLOW_UP_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

// Only web addresses are allowed, because the link is shown for the user to open.
export function isWebAddress(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isCalendarDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Validates the application fields present in a request body and ignores everything else.
export function parseApplicationDetails(
  body: unknown
): { data: Partial<ApplicationDetails> } | { error: string } {
  const input = (body ?? {}) as Record<string, unknown>;
  const data: Partial<ApplicationDetails> = {};

  for (const field of ['company', 'jobTitle', 'jobUrl', 'appliedOn', 'notes'] as const) {
    const value = input[field];
    if (value === undefined) continue;
    if (typeof value !== 'string' || value.length > MAX_LENGTHS[field]) {
      return { error: 'One of the job details is too long or not valid' };
    }
    data[field] = value.trim();
  }
  if (data.jobUrl && !isWebAddress(data.jobUrl)) {
    return { error: 'The job link must start with http:// or https://' };
  }
  if (data.appliedOn && !isCalendarDay(data.appliedOn)) {
    return { error: 'The date applied is not valid' };
  }

  if (input.applicationStatus !== undefined) {
    const status = APPLICATION_STATUSES.find((s) => s === input.applicationStatus);
    if (!status) return { error: 'Unknown application status' };
    data.applicationStatus = status;
  }
  return { data };
}

// Today's date where the user is, as "2026-12-29".
export function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function needsFollowUp(
  { applicationStatus, appliedOn }: Pick<ApplicationDetails, 'applicationStatus' | 'appliedOn'>,
  day: string
): boolean {
  if (applicationStatus !== 'applied' || !appliedOn) return false;
  return Date.parse(day) - Date.parse(appliedOn) >= FOLLOW_UP_DAYS * DAY_MS;
}
