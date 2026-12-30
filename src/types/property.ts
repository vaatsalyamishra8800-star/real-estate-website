import { Timestamp } from 'firebase/firestore/lite';

export const PROPERTY_PURPOSES = ['sale', 'rent'] as const;
export type PropertyPurpose = (typeof PROPERTY_PURPOSES)[number];

export const PROPERTY_TYPES = ['apartment', 'villa', 'house', 'plot', 'studio'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'Apartment',
  villa: 'Villa',
  house: 'Independent House',
  plot: 'Plot',
  studio: 'Studio',
};

export const SORT_OPTIONS = ['newest', 'price-asc', 'price-desc', 'size-desc'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export interface Property {
  id: string;
  title: string;
  purpose: PropertyPurpose;
  type: PropertyType;
  city: string;
  area: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number;
  amenities: string[];
  images: string[];
  description: string;
  featured: boolean;
  published: boolean;
  createdAt: Date;
}

export interface PropertyInput {
  title: string;
  purpose: PropertyPurpose;
  type: PropertyType;
  city: string;
  area: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number;
  amenities: string[];
  images: string[];
  description: string;
  featured: boolean;
  published: boolean;
}

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  propertyId: string;
  createdAt: Date;
}

export interface EnquiryInput {
  name: string;
  phone: string;
  email: string;
  message: string;
  propertyId: string;
}

export interface PropertyFilters {
  purpose: string;
  city: string;
  type: string;
  minPrice: number | null;
  maxPrice: number | null;
  bedrooms: number | null;
  sort: SortOption;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isPropertyPurpose(value: unknown): value is PropertyPurpose {
  return typeof value === 'string' && PROPERTY_PURPOSES.some((item) => item === value);
}

function isPropertyType(value: unknown): value is PropertyType {
  return typeof value === 'string' && PROPERTY_TYPES.some((item) => item === value);
}

export function isSortOption(value: string): value is SortOption {
  return SORT_OPTIONS.some((item) => item === value);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  return new Date(0);
}

export function toProperty(id: string, raw: unknown): Property | null {
  if (!isRecord(raw)) {
    return null;
  }

  const title = raw.title;
  const purpose = raw.purpose;
  const type = raw.type;
  const city = raw.city;
  const area = raw.area;
  const price = raw.price;
  const bedrooms = raw.bedrooms;
  const bathrooms = raw.bathrooms;
  const sizeSqft = raw.sizeSqft;
  const description = raw.description;
  const featured = raw.featured;
  const published = raw.published;

  if (
    typeof title !== 'string' ||
    !isPropertyPurpose(purpose) ||
    !isPropertyType(type) ||
    typeof city !== 'string' ||
    typeof area !== 'string' ||
    typeof price !== 'number' ||
    typeof bedrooms !== 'number' ||
    typeof bathrooms !== 'number' ||
    typeof sizeSqft !== 'number' ||
    typeof description !== 'string' ||
    typeof featured !== 'boolean' ||
    typeof published !== 'boolean'
  ) {
    return null;
  }

  return {
    id,
    title,
    purpose,
    type,
    city,
    area,
    price,
    bedrooms,
    bathrooms,
    sizeSqft,
    amenities: toStringArray(raw.amenities),
    images: toStringArray(raw.images),
    description,
    featured,
    published,
    createdAt: toDate(raw.createdAt),
  };
}

export function toEnquiry(id: string, raw: unknown): Enquiry | null {
  if (!isRecord(raw)) {
    return null;
  }

  const name = raw.name;
  const phone = raw.phone;
  const email = raw.email;
  const message = raw.message;
  const propertyId = raw.propertyId;

  if (
    typeof name !== 'string' ||
    typeof phone !== 'string' ||
    typeof email !== 'string' ||
    typeof message !== 'string' ||
    typeof propertyId !== 'string'
  ) {
    return null;
  }

  return {
    id,
    name,
    phone,
    email,
    message,
    propertyId,
    createdAt: toDate(raw.createdAt),
  };
}
