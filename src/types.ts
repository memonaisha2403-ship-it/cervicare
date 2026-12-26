export interface ServiceItem {
  id: number;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  features: string[];
  status: 'active' | 'upcoming' | 'disabled';
  phaseLabel: string | null;
  imageUrl: string | null;
  displayOrder: number;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface TestimonialItem {
  id: number;
  authorName: string;
  authorRole: string;
  organization: string | null;
  quote: string;
  consentVerified?: boolean;
  isPublished?: boolean;
  createdAt?: string;
}

export interface ContactInfo {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapEmbedQuery: string;
  operatingHours: string;
}

export interface SocialLinks {
  instagram: string;
  linkedin: string;
  facebook: string;
  youtube: string;
  twitter: string;
}

export interface HeroContent {
  headline: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  trustStatement: string;
  announcementText: string;
}

export interface SiteSettingsMap {
  contact_info?: ContactInfo;
  social_links?: SocialLinks;
  hero_content?: HeroContent;
}

export interface AuthUserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: 'super_admin' | 'doctor' | 'nurse' | 'patient' | 'partner';
  phone: string | null;
  city: string | null;
}

export type AppRoute =
  | '/'
  | '/about'
  | '/cervical-screening'
  | '/services'
  | '/how-it-works'
  | '/for-doctors'
  | '/for-nurses'
  | '/partners'
  | '/book'
  | '/contact'
  | '/portal'
  | '/admin';
