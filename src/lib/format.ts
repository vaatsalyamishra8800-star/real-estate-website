import { FirebaseError } from 'firebase/app';
import type { PropertyPurpose } from '../types/property';

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatIndianPrice(price: number, purpose: PropertyPurpose): string {
  const formatted = `Rs ${indianNumberFormatter.format(Math.round(price))}`;
  return purpose === 'rent' ? `${formatted} / month` : formatted;
}

export function formatSize(sizeSqft: number): string {
  return `${indianNumberFormatter.format(Math.round(sizeSqft))} sq ft`;
}

export function formatDate(date: Date): string {
  if (date.getTime() === 0) {
    return 'Recently added';
  }
  return dateFormatter.format(date);
}

export function getSafeImagePath(path: string | undefined): string {
  if (!path) {
    return '/images/property-placeholder.svg';
  }
  const trimmed = path.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return '/images/property-placeholder.svg';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim();
  const digitCount = cleaned.replace(/\D/g, '').length;
  return cleaned.length >= 7 && cleaned.length <= 20 && digitCount >= 7;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied') {
      return 'Access was refused by the database security rules.';
    }
    if (error.code === 'unavailable') {
      return 'Cannot reach the database right now. Please check your connection and try again.';
    }
    if (error.code === 'invalid-argument') {
      return 'Some submitted values were invalid. Please check your entries and try again.';
    }
  }
  if (error instanceof Error && error.message.includes('Firebase is not configured')) {
    return error.message;
  }
  return fallback;
}
