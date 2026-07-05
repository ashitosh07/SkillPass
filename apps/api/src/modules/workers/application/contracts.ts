import { WorkerFull } from './ports';

export interface SkillView {
  id: string;
  name: string;
  category: string;
  verified: boolean;
}

export interface KycView {
  kind: string;
  status: string;
  maskedValue: string | null;
}

export interface MyWorkerProfile {
  id: string;
  slug: string | null;
  headline: string | null;
  bio: string | null;
  yearsExperience: number | null;
  hourlyRate: number | null;
  serviceRadiusKm: number;
  baseLat: number | null;
  baseLng: number | null;
  languages: string[];
  isAvailable: boolean;
  onboardingStatus: string;
  skills: SkillView[];
  kyc: KycView[];
  portfolio: { id: string; mediaKey: string; mediaType: string; caption: string | null }[];
  certificates: { id: string; title: string; issuer: string | null; verified: boolean }[];
  availability: { dayOfWeek: number; startMin: number; endMin: number }[];
}

/** Public digital business card — deliberately excludes phone, email and any PII. */
export interface PublicWorkerProfile {
  id: string;
  slug: string | null;
  displayName: string | null;
  headline: string | null;
  bio: string | null;
  yearsExperience: number | null;
  hourlyRate: number | null;
  serviceRadiusKm: number;
  languages: string[];
  isAvailable: boolean;
  skills: { name: string; category: string; verified: boolean }[];
  portfolio: { mediaKey: string; mediaType: string; caption: string | null }[];
  certificates: { title: string; issuer: string | null; verified: boolean }[];
  verifications: Record<string, string>;
}

const mapSkills = (w: WorkerFull): SkillView[] =>
  w.skills.map((ws) => ({
    id: ws.skill.id,
    name: ws.skill.name,
    category: ws.skill.category.name,
    verified: ws.isVerified,
  }));

const buildVerifications = (w: WorkerFull): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const k of w.kyc) {
    out[k.kind.toLowerCase()] = k.status;
  }
  return out;
};

export function toKycView(k: WorkerFull['kyc'][number]): KycView {
  return { kind: k.kind, status: k.status, maskedValue: k.maskedValue };
}

export function toMyProfile(w: WorkerFull): MyWorkerProfile {
  return {
    id: w.id,
    slug: w.publicSlug,
    headline: w.headline,
    bio: w.bio,
    yearsExperience: w.yearsExperience,
    hourlyRate: w.hourlyRate ? w.hourlyRate.toNumber() : null,
    serviceRadiusKm: w.serviceRadiusKm,
    baseLat: w.baseLat,
    baseLng: w.baseLng,
    languages: w.languages,
    isAvailable: w.isAvailable,
    onboardingStatus: w.onboardingStatus,
    skills: mapSkills(w),
    kyc: w.kyc.map(toKycView),
    portfolio: w.portfolio.map((p) => ({
      id: p.id,
      mediaKey: p.mediaKey,
      mediaType: p.mediaType,
      caption: p.caption,
    })),
    certificates: w.certificates.map((c) => ({
      id: c.id,
      title: c.title,
      issuer: c.issuer,
      verified: c.isVerified,
    })),
    availability: w.availability.map((a) => ({
      dayOfWeek: a.dayOfWeek,
      startMin: a.startMin,
      endMin: a.endMin,
    })),
  };
}

export function toPublicProfile(w: WorkerFull): PublicWorkerProfile {
  return {
    id: w.id,
    slug: w.publicSlug,
    displayName: w.user.displayName,
    headline: w.headline,
    bio: w.bio,
    yearsExperience: w.yearsExperience,
    hourlyRate: w.hourlyRate ? w.hourlyRate.toNumber() : null,
    serviceRadiusKm: w.serviceRadiusKm,
    languages: w.languages,
    isAvailable: w.isAvailable,
    skills: mapSkills(w).map(({ name, category, verified }) => ({ name, category, verified })),
    portfolio: w.portfolio.map((p) => ({
      mediaKey: p.mediaKey,
      mediaType: p.mediaType,
      caption: p.caption,
    })),
    certificates: w.certificates.map((c) => ({
      title: c.title,
      issuer: c.issuer,
      verified: c.isVerified,
    })),
    verifications: buildVerifications(w),
  };
}
