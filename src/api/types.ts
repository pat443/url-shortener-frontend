export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export type LinkStatus = 'ACTIVE' | 'EXPIRED' | 'EXHAUSTED' | 'DISABLED';

export interface ShortLink {
  id: string;
  code: string;
  targetUrl: string;
  ownerId: string;
  expiresAt: string | null;
  maxClicks: number | null;
  clickCount: number;
  disabledAt: string | null;
  hasPassword: boolean;
  status: LinkStatus;
  createdAt: string;
  updatedAt: string;
}

export type DeviceType = 'MOBILE' | 'DESKTOP' | 'BOT';

export interface StatsDay {
  date: string;
  clicks: number;
  uniqueVisitors: number;
}

export interface StatsDevice {
  device: DeviceType;
  clicks: number;
}

export interface StatsReferrer {
  host: string | null;
  clicks: number;
}

export interface LinkStats {
  linkId: string;
  from: string;
  to: string;
  includeBots: boolean;
  totalClicks: number;
  uniqueVisitors: number;
  botClicks: number;
  byDay: StatsDay[];
  byDevice: StatsDevice[];
  byReferrer: StatsReferrer[];
}

export type AbuseReportStatus = 'OPEN' | 'RESOLVED';

export interface AbuseReport {
  id: string;
  linkId: string;
  linkCode: string;
  linkTargetUrl: string;
  linkDisabledAt: string | null;
  reason: string;
  status: AbuseReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AbuseReportCreated {
  id: string;
  status: AbuseReportStatus;
  createdAt: string;
}

export interface ResolveReportResult {
  id: string;
  status: AbuseReportStatus;
  updatedAt: string;
}

export interface AdminDisableResult {
  link: ShortLink;
  resolvedReports: number;
}

export interface UnlockResult {
  targetUrl: string;
}

export interface HealthResponse {
  status: 'ok';
  database: 'up';
  timestamp: string;
}
