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
} from 'firebase/firestore/lite';
import { getFirebaseDb } from './firebase';
import { toProperty, type EnquiryInput, type Property } from '../types/property';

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
