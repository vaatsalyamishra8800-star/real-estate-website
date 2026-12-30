import { FirebaseError } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore/lite';
import { getFirebaseApp, getFirebaseDb } from './firebase';

let cachedAuth: Auth | null = null;

export function getFirebaseAuth(): Auth {
  if (!cachedAuth) {
    cachedAuth = getAuth(getFirebaseApp());
  }
  return cachedAuth;
}

export async function checkIsAdmin(uid: string): Promise<boolean> {
  const db = getFirebaseDb();
  try {
    const adminDoc = await getDoc(doc(db, 'admins', uid));
    return adminDoc.exists();
  } catch (error: unknown) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return false;
    }
    throw error;
  }
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/missing-password':
        return 'Please enter your password.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email or password is incorrect.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error while signing in. Please check your connection.';
      default:
        return 'Sign-in failed. Please check your details and try again.';
    }
  }
  if (error instanceof Error && error.message.includes('Firebase is not configured')) {
    return error.message;
  }
  return 'Could not sign in right now. Please try again.';
}
