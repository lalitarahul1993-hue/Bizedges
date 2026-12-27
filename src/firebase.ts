import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { WorkspaceMode } from './types/modes';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Verify Firestore connectivity on startup without requiring public rules.
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type CloudRecordCollection =
  | 'shops'
  | 'products'
  | 'invoices'
  | 'staff'
  | 'attendance'
  | 'salarySlips'
  | 'crmLeads'
  | 'vendors'
  | 'purchaseOrders'
  | 'workOrders'
  | 'caProfile'
  | 'caClients'
  | 'caTasks'
  | 'caDocuments'
  | 'caDscRecords'
  | 'caInvoices'
  | 'caStaff'
  | 'clinicProfile'
  | 'clinicPatients'
  | 'clinicQueue'
  | 'clinicMedicines'
  | 'clinicPrescriptions'
  | 'clinicReceipts'
  | 'clinicStaff'
  | 'leaveRequests'
  | 'regularizationRequests'
  | 'staffClaims'
  | 'staffTasks'
  | 'staffEodReports'
  | 'announcements';

export interface CloudUserProfile {
  ownerId: string;
  email: string;
  displayName: string;
  workspaceMode: WorkspaceMode;
}

export interface CloudRecordEntry {
  docId: string;
  collection: CloudRecordCollection;
  data: Record<string, unknown>;
}

const STRIPPED_SECRET_KEYS = new Set(['ownerPassword']);
const IMAGE_BASE64_KEYS = new Set([
  'photoDataUrl',
  'checkInPhoto',
  'checkOutPhoto',
  'logoDataUrl',
]);

/**
 * Strips undefined values, plaintext passwords, and inline base64 images so
 * outgoing Firestore records stay compact (<1MB) and comply with firestore.rules.
 */
export function sanitizeForFirestore(value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value === null || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    return value.length > 8000 ? value.slice(0, 8000) : value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeForFirestore(item))
      .filter((item) => item !== undefined);
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, rawVal] of Object.entries(value as Record<string, unknown>)) {
      if (STRIPPED_SECRET_KEYS.has(key)) continue;
      if (
        IMAGE_BASE64_KEYS.has(key) &&
        typeof rawVal === 'string' &&
        rawVal.startsWith('data:')
      ) {
        continue;
      }
      const cleaned = sanitizeForFirestore(rawVal);
      if (cleaned !== undefined) {
        out[key] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

/**
 * Ensures any record ID complies with firestore.rules isValidId(): ^[a-zA-Z0-9_\-]+$ (max 128).
 */
export function toSafeDocId(collectionName: CloudRecordCollection, rawId: string): string {
  const combined = `${collectionName}__${rawId}`;
  const cleaned = combined.replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 128);
}

/**
 * Ensures the cached JWT ID token reflects `email_verified: true` after a user
 * verifies their email (reload() alone does NOT refresh the ID token sent to Firestore).
 */
export async function ensureFreshVerifiedToken(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  try {
    const tokenResult = await user.getIdTokenResult(false);
    if (tokenResult.claims.email_verified === true) {
      return true;
    }
    const refreshedToken = await user.getIdTokenResult(true);
    return refreshedToken.claims.email_verified === true;
  } catch {
    return false;
  }
}

export async function ensureUserProfileDoc(
  user: User,
  workspaceMode: WorkspaceMode,
  displayNameOverride?: string
): Promise<void> {
  const tokenVerified = await ensureFreshVerifiedToken(user);
  if (!tokenVerified) return;

  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeEmail = (user.email || '').trim().slice(0, 254);
  const safeName = (displayNameOverride || user.displayName || safeEmail.split('@')[0] || 'Owner')
    .trim()
    .slice(0, 120);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        email: safeEmail,
        displayName: safeName,
        workspaceMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as Partial<CloudUserProfile>;
      if (
        existing.email !== safeEmail ||
        existing.displayName !== safeName ||
        existing.workspaceMode !== workspaceMode
      ) {
        await updateDoc(ref, {
          displayName: safeName,
          email: safeEmail,
          workspaceMode,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function loadUserCloudData(uid: string): Promise<{
  profile: CloudUserProfile | null;
  records: CloudRecordEntry[];
}> {
  const userPath = `users/${uid}`;
  const recordsPath = `users/${uid}/records`;
  let profile: CloudUserProfile | null = null;

  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (profileSnap.exists()) {
      const p = profileSnap.data();
      profile = {
        ownerId: String(p.ownerId || uid),
        email: String(p.email || ''),
        displayName: String(p.displayName || ''),
        workspaceMode:
          p.workspaceMode === 'ca_tax' || p.workspaceMode === 'doctor_clinic'
            ? p.workspaceMode
            : 'retail_factory',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const records: CloudRecordEntry[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'records'),
      where('ownerId', '==', uid),
      limit(500)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (typeof d.collection === 'string' && d.data && typeof d.data === 'object') {
        records.push({
          docId: docSnap.id,
          collection: d.collection as CloudRecordCollection,
          data: d.data as Record<string, unknown>,
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recordsPath);
  }

  return { profile, records };
}

export interface BatchSyncItem {
  docId: string;
  collection: CloudRecordCollection;
  data: Record<string, unknown>;
  isNew: boolean;
}

export async function batchSyncUserRecords(
  user: User,
  workspaceMode: WorkspaceMode,
  upserts: BatchSyncItem[],
  deletes: string[]
): Promise<void> {
  const tokenVerified = await ensureFreshVerifiedToken(user);
  if (!tokenVerified) return;
  if (upserts.length === 0 && deletes.length === 0) return;

  const userPath = `users/${user.uid}`;
  const recordsPath = `users/${user.uid}/records`;
  const profileRef = doc(db, 'users', user.uid);
  const safeEmail = (user.email || '').trim().slice(0, 254);
  const safeName = (user.displayName || safeEmail.split('@')[0] || 'Owner').trim().slice(0, 120);

  let parentExists = false;
  try {
    const parentSnap = await getDoc(profileRef);
    parentExists = parentSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  // Firestore writeBatch supports up to 500 ops; chunk conservatively at 350.
  const ops: Array<
    | { kind: 'upsert'; item: BatchSyncItem }
    | { kind: 'delete'; docId: string }
  > = [
    ...upserts.map((item) => ({ kind: 'upsert' as const, item })),
    ...deletes.map((docId) => ({ kind: 'delete' as const, docId })),
  ];

  const CHUNK_SIZE = 350;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const slice = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);

    if (i === 0 && !parentExists) {
      batch.set(profileRef, {
        ownerId: user.uid,
        email: safeEmail,
        displayName: safeName,
        workspaceMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      parentExists = true;
    }

    for (const op of slice) {
      const ref = doc(db, 'users', user.uid, 'records', op.kind === 'upsert' ? op.item.docId : op.docId);
      if (op.kind === 'delete') {
        batch.delete(ref);
      } else {
        const sanitized = sanitizeForFirestore(op.item.data) as Record<string, unknown>;
        // Limit top-level map keys to stay well inside rules bound (60 keys).
        const boundedEntries = Object.entries(sanitized).slice(0, 58);
        const boundedData = Object.fromEntries(boundedEntries);

        if (op.item.isNew) {
          batch.set(ref, {
            ownerId: user.uid,
            collection: op.item.collection,
            data: boundedData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(ref, {
            data: boundedData,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, recordsPath);
    }
  }
}

export function isStandaloneTopWindow(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export async function signInWithGoogleAuth(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithGoogleRedirectAuth(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  if (!isStandaloneTopWindow()) return null;
  const result = await getRedirectResult(auth);
  return result?.user || null;
}

export async function signInWithEmailAuth(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmailAuth(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(result.user, { displayName: displayName.trim().slice(0, 120) });
  }
  try {
    await sendEmailVerification(result.user);
  } catch {
    // Non-fatal; user can resend from banner.
  }
  return result.user;
}

export async function sendFirebasePasswordResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendFirebaseVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signOutFirebaseAuth(): Promise<void> {
  await signOut(auth);
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials or sign up.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/unauthorized-domain':
      return `This domain (${host}) is not authorized for Google Sign-In yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In popup was closed before completing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Another Google Sign-In request was opened. Please wait and try once.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Allow popups for this site or try again.';
    case 'auth/web-storage-unsupported':
      return 'Browser storage is blocked. Enable cookies/storage and try Google Sign-In again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your internet connection.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export type { User as FirebaseUser };
