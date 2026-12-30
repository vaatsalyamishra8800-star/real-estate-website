import { FirebaseError } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore/lite';
import { getFirebaseDb } from './firebase';
import {
  toEnquiry,
  toProperty,
  type Enquiry,
  type Property,
  type PropertyInput,
} from '../types/property';

export async function fetchAllProperties(): Promise<Property[]> {
  const db = getFirebaseDb();
  const snapshot = await getDocs(collection(db, 'properties'));
  const items: Property[] = [];

  for (const docSnap of snapshot.docs) {
    const parsed = toProperty(docSnap.id, docSnap.data());
    if (parsed) {
      items.push(parsed);
    }
  }

  return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function createProperty(input: PropertyInput): Promise<string> {
  const db = getFirebaseDb();
  const ref = await addDoc(collection(db, 'properties'), {
    title: input.title,
    purpose: input.purpose,
    type: input.type,
    city: input.city,
    area: input.area,
    price: input.price,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    sizeSqft: input.sizeSqft,
    amenities: input.amenities,
    images: input.images,
    description: input.description,
    featured: input.featured,
    published: input.published,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProperty(id: string, input: PropertyInput): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'properties', id), {
    title: input.title,
    purpose: input.purpose,
    type: input.type,
    city: input.city,
    area: input.area,
    price: input.price,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    sizeSqft: input.sizeSqft,
    amenities: input.amenities,
    images: input.images,
    description: input.description,
    featured: input.featured,
    published: input.published,
  });
}

export async function setPropertyPublished(id: string, published: boolean): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'properties', id), { published });
}

export async function deleteProperty(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, 'properties', id));
}

export async function fetchAllEnquiries(): Promise<Enquiry[]> {
  const db = getFirebaseDb();
  const snapshot = await getDocs(collection(db, 'enquiries'));
  const items: Enquiry[] = [];

  for (const docSnap of snapshot.docs) {
    const parsed = toEnquiry(docSnap.id, docSnap.data());
    if (parsed) {
      items.push(parsed);
    }
  }

  return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function deleteEnquiry(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, 'enquiries', id));
}

export interface RuleCheckResult {
  writeRefused: boolean;
  enquiriesRefused: boolean;
  writeDetail: string;
  enquiriesDetail: string;
}

// Only called from the non-admin screen to verify Firestore rules reject writes and enquiry reads.
export async function runNonAdminRuleCheck(): Promise<RuleCheckResult> {
  const db = getFirebaseDb();

  let writeRefused = false;
  let writeDetail = 'Unexpectedly allowed by rules.';
  try {
    await setDoc(doc(db, 'properties', 'non-admin-rule-check'), {
      title: 'Rule check listing',
      purpose: 'sale',
      type: 'apartment',
      city: 'Bengaluru',
      area: 'Indiranagar',
      price: 5000000,
      bedrooms: 2,
      bathrooms: 2,
      sizeSqft: 1100,
      amenities: [],
      images: ['/images/property-placeholder.svg'],
      description: 'Temporary check document that must be refused by security rules.',
      featured: false,
      published: false,
      createdAt: serverTimestamp(),
    });
  } catch (error: unknown) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      writeRefused = true;
      writeDetail = 'Refused by Firestore rules (permission-denied).';
    } else {
      writeDetail = 'Failed for a different reason than permission-denied.';
    }
  }

  let enquiriesRefused = false;
  let enquiriesDetail = 'Unexpectedly allowed by rules.';
  try {
    await getDocs(collection(db, 'enquiries'));
  } catch (error: unknown) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      enquiriesRefused = true;
      enquiriesDetail = 'Refused by Firestore rules (permission-denied).';
    } else {
      enquiriesDetail = 'Failed for a different reason than permission-denied.';
    }
  }

  return { writeRefused, enquiriesRefused, writeDetail, enquiriesDetail };
}
