import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  collection,
  limit,
  query,
  setDoc,
  writeBatch
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  INITIAL_SITES,
  INITIAL_EQUIPMENT_CHECKS,
  INITIAL_FORUM_POSTS,
  INITIAL_ANNOUNCEMENTS
} from './utils/dashboardLogic.ts';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const AUTHORIZED_STAFF_EMAILS = [
  'streamlined.watershedinstitute@gmail.com',
  'jsmith@thewatershed.org',
  'aidenshah07@gmail.com',
  'jamie.caldwell@princeton.edu',
  'jeffreysmith@princeton.edu',
];

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function isUserAuthorizedStaff(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const email = user.email?.toLowerCase() ?? '';
  if (AUTHORIZED_STAFF_EMAILS.includes(email)) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export async function signInStaffWithGoogle(): Promise<
  { ok: true; user: User } | { ok: false; error: string }
> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const authorized = await isUserAuthorizedStaff(result.user);
    if (!authorized) {
      const attemptedEmail = result.user.email || 'this Google account';
      await signOut(auth).catch(() => {});
      return {
        ok: false,
        error: `${attemptedEmail} is not authorized for staff edits. Please sign in with an authorized staff Google account (${AUTHORIZED_STAFF_EMAILS.join(', ')}).`,
      };
    }
    await ensureInitialDataSeeded();
    return { ok: true, user: result.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'Google sign-in was cancelled. Please try again.' };
    }
    if (code === 'auth/popup-blocked') {
      return { ok: false, error: 'Sign-in popup was blocked by your browser. Please allow popups and try again.' };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Google sign-in failed. Please try again.',
    };
  }
}

export async function signOutStaffFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

// Connection test as required by skill
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firestore connection verified successfully.');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client offline, utilizing cached storage.');
    }
  }
}

interface SeedMetaDoc {
  sitesSeeded?: boolean;
  equipmentSeeded?: boolean;
  forumSeeded?: boolean;
  announcementsSeeded?: boolean;
  updatedAt?: string;
}

let inFlightSeedPromise: Promise<boolean> | null = null;
let completedSeeded = false;

/**
 * Seeds each Firestore collection at most once using config/seedMeta so that:
 * 1) All collections exist in Firestore across every device from the start.
 * 2) Intentional deletions (even deleting the last item) are never resurrected.
 * 3) Existing remote edits are never overwritten.
 * 4) Writes only occur when an authorized staff member is authenticated.
 */
export function ensureInitialDataSeeded(): Promise<boolean> {
  if (completedSeeded) return Promise.resolve(true);
  if (inFlightSeedPromise) return inFlightSeedPromise;

  const run = async (): Promise<boolean> => {
    try {
      const seedRef = doc(db, 'config', 'seedMeta');
      const seedSnap = await getDoc(seedRef);
      const meta: SeedMetaDoc = seedSnap.exists() ? (seedSnap.data() as SeedMetaDoc) : {};

      if (
        meta.sitesSeeded &&
        meta.equipmentSeeded &&
        meta.forumSeeded &&
        meta.announcementsSeeded
      ) {
        completedSeeded = true;
        return true;
      }

      const staffReady = await isUserAuthorizedStaff(auth.currentUser);
      if (!staffReady) {
        return false;
      }

      const nextMeta: SeedMetaDoc = { ...meta };

      const seedIfEmpty = async <T extends { id: string }>(
        colName: string,
        flagKey: keyof Omit<SeedMetaDoc, 'updatedAt'>,
        items: T[]
      ) => {
        if (nextMeta[flagKey]) return;
        const existing = await getDocs(query(collection(db, colName), limit(1)));
        if (existing.empty && items.length > 0) {
          const batch = writeBatch(db);
          for (const item of items) {
            batch.set(doc(db, colName, item.id), item);
          }
          await batch.commit();
        }
        nextMeta[flagKey] = true;
      };

      await seedIfEmpty('sites', 'sitesSeeded', INITIAL_SITES);
      await seedIfEmpty('equipment', 'equipmentSeeded', INITIAL_EQUIPMENT_CHECKS);
      await seedIfEmpty('forum', 'forumSeeded', INITIAL_FORUM_POSTS);
      await seedIfEmpty('announcements', 'announcementsSeeded', INITIAL_ANNOUNCEMENTS);

      await setDoc(
        seedRef,
        {
          ...nextMeta,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      completedSeeded = true;
      return true;
    } catch (err) {
      console.warn('Initial data seeding skipped:', err);
      return false;
    } finally {
      inFlightSeedPromise = null;
    }
  };

  inFlightSeedPromise = run();
  return inFlightSeedPromise;
}
