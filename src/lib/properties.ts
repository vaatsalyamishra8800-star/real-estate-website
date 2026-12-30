import { FirebaseError } from 'firebase/app';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import {
  toProperty,
  type EnquiryInput,
  type Property,
  type PropertyFilters,
} from '../types/property';

export async function fetchPublishedProperties(): Promise<Property[]> {
  const db = getFirebaseDb();
  // Rules require published == true on public reads. Sort in memory so no composite index is needed.
  const publishedQuery = query(
    collection(db, 'properties'),
    where('published', '==', true),
  );
  const snapshot = await getDocs(publishedQuery);
  const items: Property[] = [];

  for (const docSnap of snapshot.docs) {
    const parsed = toProperty(docSnap.id, docSnap.data());
    if (parsed && parsed.published) {
      items.push(parsed);
    }
  }

  return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function fetchPublishedPropertyById(id: string): Promise<Property | null> {
  const trimmedId = id.trim();
  if (!trimmedId) {
    return null;
  }

  const db = getFirebaseDb();
  try {
    const snapshot = await getDoc(doc(db, 'properties', trimmedId));
    if (!snapshot.exists()) {
      return null;
    }
    const parsed = toProperty(snapshot.id, snapshot.data());
    if (!parsed || !parsed.published) {
      return null;
    }
    return parsed;
  } catch (error: unknown) {
    // Rules deny reads on both missing and unpublished documents for visitors, so show not-found.
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return null;
    }
    throw error;
  }
}

export function filterAndSortProperties(
  properties: Property[],
  filters: PropertyFilters,
): Property[] {
  const cityFilter = filters.city.trim().toLowerCase();

  const filtered = properties.filter((item) => {
    if (filters.purpose && item.purpose !== filters.purpose) {
      return false;
    }
    if (cityFilter && item.city.toLowerCase() !== cityFilter) {
      return false;
    }
    if (filters.type && item.type !== filters.type) {
      return false;
    }
    if (filters.minPrice !== null && item.price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== null && item.price > filters.maxPrice) {
      return false;
    }
    if (filters.bedrooms !== null && item.bedrooms < filters.bedrooms) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (filters.sort === 'price-asc') {
      return a.price - b.price;
    }
    if (filters.sort === 'price-desc') {
      return b.price - a.price;
    }
    if (filters.sort === 'size-desc') {
      return b.sizeSqft - a.sizeSqft;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return sorted;
}

export async function submitEnquiry(input: EnquiryInput): Promise<void> {
  const db = getFirebaseDb();
  await addDoc(collection(db, 'enquiries'), {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    message: input.message.trim(),
    propertyId: input.propertyId.trim(),
    createdAt: serverTimestamp(),
  });
}
