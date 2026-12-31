import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  linkWithCredential,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export type WorkspaceMode = 'retail_factory';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
if (typeof window !== 'undefined') {
  void setPersistence(auth, browserLocalPersistence).catch(() => {
    // Fallback to Firebase default persistence if localStorage is restricted
  });
}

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
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : undefined;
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
  console.error('Firestore Error:', rawCode || 'unknown', JSON.stringify(errInfo));
  const wrapped = new Error(JSON.stringify(errInfo)) as Error & { code?: string };
  if (rawCode) {
    wrapped.code = rawCode;
  }
  throw wrapped;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code).toLowerCase()
      : '';
  if (code === 'resource-exhausted' || code.includes('resource-exhausted')) {
    return true;
  }
  const msg = (
    err instanceof Error ? err.message : typeof err === 'string' ? err : ''
  ).toLowerCase();
  return (
    msg.includes('resource-exhausted') ||
    msg.includes('quota exceeded') ||
    msg.includes('exceeded your firestore quota') ||
    msg.includes('exceeded quota')
  );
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
  | 'crmQuotations'
  | 'crmOrders'
  | 'crmCustomers'
  | 'crmTickets'
  | 'vendors'
  | 'purchaseOrders'
  | 'workOrders'
  | 'leaveRequests'
  | 'regularizationRequests'
  | 'staffClaims'
  | 'staffTasks'
  | 'staffEodReports'
  | 'announcements'
  | 'workforceChannels';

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
  'logoDataUrl',
]);
const ATTENDANCE_PHOTO_KEYS = new Set([
  'checkInPhoto',
  'checkOutPhoto',
]);
const MAX_ATTENDANCE_PHOTO_CHARS = 120000;

/**
 * Strips undefined values, plaintext passwords, and oversized inline base64 images so
 * outgoing Firestore records stay compact (<1MB) and comply with firestore.rules.
 * Compact attendance selfie JPEGs (checkInPhoto / checkOutPhoto) are preserved so both
 * Admin and Staff can view live proof across devices.
 */
export function sanitizeForFirestore(value: unknown, currentKey?: string): unknown {
  if (value === undefined) return undefined;
  if (value === null || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    if (currentKey && ATTENDANCE_PHOTO_KEYS.has(currentKey)) {
      if (value.startsWith('data:image/') && value.length <= MAX_ATTENDANCE_PHOTO_CHARS) {
        return value;
      }
      if (!value.startsWith('data:') && value.length <= 8000) {
        return value;
      }
      return undefined;
    }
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
      const cleaned = sanitizeForFirestore(rawVal, key);
      if (cleaned !== undefined) {
        out[key] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

/**
 * Deterministic JSON stringify with recursively sorted object keys so comparing
 * Firestore records against React state never triggers false echo writes due to key ordering.
 */
export function canonicalStringify(value: unknown): string {
  const normalize = (val: unknown): unknown => {
    if (val === null || val === undefined || typeof val !== 'object') {
      return val;
    }
    if (Array.isArray(val)) {
      return val.map(normalize);
    }
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(val as Record<string, unknown>).sort()) {
      const v = (val as Record<string, unknown>)[key];
      if (v !== undefined) {
        sorted[key] = normalize(v);
      }
    }
    return sorted;
  };
  return JSON.stringify(normalize(value));
}

export function extractFirebaseErrorInfo(err: unknown): { code: string; message: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : 'unknown';
  let message = err instanceof Error ? err.message : String(err);
  try {
    if (message.startsWith('{')) {
      const parsed = JSON.parse(message) as { error?: string };
      if (parsed?.error) message = parsed.error;
    }
  } catch {
    // keep raw message
  }
  return { code, message };
}

/**
 * Ensures any record ID complies with firestore.rules isValidId(): ^[a-zA-Z0-9_\-]+$ (max 128).
 */
export function toSafeDocId(collectionName: CloudRecordCollection, rawId: string): string {
  const combined = `${collectionName}__${rawId}`;
  const cleaned = combined.replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 128);
}

export async function ensureUserProfileDoc(
  user: User,
  workspaceMode: WorkspaceMode,
  displayNameOverride?: string,
  knownProfile?: CloudUserProfile | null
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeEmail = (user.email || '').trim().slice(0, 254);
  const safeName = (displayNameOverride || user.displayName || safeEmail.split('@')[0] || 'Owner')
    .trim()
    .slice(0, 120);

  try {
    if (knownProfile !== undefined) {
      if (!knownProfile) {
        await setDoc(
          ref,
          {
            ownerId: user.uid,
            email: safeEmail,
            displayName: safeName,
            workspaceMode,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else if (
        knownProfile.email !== safeEmail ||
        knownProfile.displayName !== safeName ||
        knownProfile.workspaceMode !== workspaceMode
      ) {
        await updateDoc(ref, {
          displayName: safeName,
          email: safeEmail,
          workspaceMode,
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(
        ref,
        {
          ownerId: user.uid,
          email: safeEmail,
          displayName: safeName,
          workspaceMode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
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

export async function loadUserCloudData(
  uid: string,
  options?: {
    pageSize?: number;
    maxPages?: number;
    startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null;
  }
): Promise<{
  profile: CloudUserProfile | null;
  records: CloudRecordEntry[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> {
  const userPath = `users/${uid}`;
  const recordsPath = `users/${uid}/records`;
  let profile: CloudUserProfile | null = null;
  const pageSize = Math.min(Math.max(options?.pageSize ?? 200, 10), 300);
  const maxPages = Math.min(Math.max(options?.maxPages ?? 1, 1), 3);

  // Skip re-reading profile when fetching subsequent pagination pages
  if (!options?.startAfterDoc) {
    try {
      const profileSnap = await getDoc(doc(db, 'users', uid));
      if (profileSnap.exists()) {
        const p = profileSnap.data();
        profile = {
          ownerId: String(p.ownerId || uid),
          email: String(p.email || ''),
          displayName: String(p.displayName || ''),
          workspaceMode: 'retail_factory',
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  }

  const records: CloudRecordEntry[] = [];
  let lastDoc: QueryDocumentSnapshot<DocumentData> | null = options?.startAfterDoc || null;
  let hasMore = false;

  try {
    for (let page = 0; page < maxPages; page++) {
      const q: Query<DocumentData> = lastDoc
        ? query(
            collection(db, 'users', uid, 'records'),
            where('ownerId', '==', uid),
            startAfter(lastDoc),
            limit(pageSize)
          )
        : query(
            collection(db, 'users', uid, 'records'),
            where('ownerId', '==', uid),
            limit(pageSize)
          );

      const snap: QuerySnapshot<DocumentData> = await getDocs(q);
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

      if (snap.size < pageSize) {
        hasMore = false;
        break;
      }
      lastDoc = snap.docs[snap.docs.length - 1];
      hasMore = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recordsPath);
  }

  return { profile, records, lastDoc, hasMore };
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
  deletes: string[],
  options?: { knownParentExists?: boolean }
): Promise<void> {
  if (upserts.length === 0 && deletes.length === 0) return;

  const userPath = `users/${user.uid}`;
  const recordsPath = `users/${user.uid}/records`;
  const profileRef = doc(db, 'users', user.uid);
  const safeEmail = (user.email || '').trim().slice(0, 254);
  const safeName = (user.displayName || safeEmail.split('@')[0] || 'Owner').trim().slice(0, 120);

  let parentExists = options?.knownParentExists ?? false;
  if (options?.knownParentExists === undefined) {
    try {
      const parentSnap = await getDoc(profileRef);
      parentExists = parentSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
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
      batch.set(
        profileRef,
        {
          ownerId: user.uid,
          email: safeEmail,
          displayName: safeName,
          workspaceMode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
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
          batch.set(
            ref,
            {
              ownerId: user.uid,
              collection: op.item.collection,
              data: boundedData,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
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
    } catch (batchErr) {
      const { code, message } = extractFirebaseErrorInfo(batchErr);
      console.error('[Firestore] batchSyncUserRecords failed:', code, message, batchErr);
      // NEVER amplify quota/permission errors into hundreds of per-document fallback reads/writes!
      if (
        isQuotaExceededError(batchErr) ||
        code === 'permission-denied' ||
        code === 'unauthenticated' ||
        slice.length > 10
      ) {
        throw batchErr;
      }
      // Small-slice recovery only for transient doc-level mismatch (e.g., updateDoc on missing doc)
      for (const op of slice) {
        const docId = op.kind === 'upsert' ? op.item.docId : op.docId;
        const ref = doc(db, 'users', user.uid, 'records', docId);
        try {
          if (op.kind === 'delete') {
            await deleteDoc(ref);
          } else {
            const sanitized = sanitizeForFirestore(op.item.data) as Record<string, unknown>;
            const boundedData = Object.fromEntries(Object.entries(sanitized).slice(0, 58));
            if (op.item.isNew) {
              await setDoc(
                ref,
                {
                  ownerId: user.uid,
                  collection: op.item.collection,
                  data: boundedData,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            } else {
              await updateDoc(ref, {
                data: boundedData,
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch (docErr) {
          console.error('[Firestore] per-doc sync failed:', `${recordsPath}/${docId}`, docErr);
          throw docErr;
        }
      }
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

const GOOGLE_REDIRECT_PENDING_KEY = 'royal_bizedge_google_redirect_pending_v1';
const GOOGLE_REDIRECT_TTL_MS = 10 * 60 * 1000;

export function markGoogleRedirectPending(): void {
  try {
    localStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function clearGoogleRedirectPending(): void {
  try {
    localStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
  } catch {
    // ignore storage errors
  }
}

export function hasGoogleRedirectPending(): boolean {
  try {
    const raw = localStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || Date.now() - ts > GOOGLE_REDIRECT_TTL_MS) {
      localStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function signInWithGoogleAuth(): Promise<User> {
  clearGoogleRedirectPending();
  await setPersistence(auth, browserLocalPersistence).catch(() => {});
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithGoogleRedirectAuth(): Promise<void> {
  await setPersistence(auth, browserLocalPersistence).catch(() => {});
  markGoogleRedirectPending();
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

export interface StaffCloudLoginRecord {
  ownerUid: string;
  shopId: string;
  shopName: string;
  shopCategory: string;
  shopPlan: string;
  shopStatus: string;
  shopExpiryDate: string;
  shopTrialEndsAt: string;
  shopAddress: string;
  shopPhone: string;
  shopGstin: string;
  shopInvoiceFooter: string;
  staffId: string;
  staffName: string;
  staffPhone: string;
  roleTitle: string;
  department: string;
  loginId: string;
  monthlySalary: number;
  joinedDate: string;
  staffStatus: string;
  shiftCheckIn: string;
  shiftCheckOut: string;
  lateGraceMinutes: number;
  latePenaltyAmount: number;
  overtimeRatePerHour: number;
  syncKey?: string;
}

/**
 * Computes a deterministic 64-char SHA-256 hex credential key from loginId + password.
 * Used as the Firestore document ID under /staffLogins/{credentialKey} so plaintext
 * passwords are never stored in /staffLogins and listing/enumeration is impossible.
 */
export async function computeStaffCredentialKey(
  loginId: string,
  password: string
): Promise<string> {
  const normalized = `${loginId.trim().toLowerCase()}::${password.trim()}`;
  const encoded = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface StaffLoginUpsertResult {
  ok: boolean;
  conflict?: boolean;
  code?: string;
  error?: string;
}

export async function upsertStaffLoginCloud(
  user: User,
  credentialKey: string,
  record: Omit<StaffCloudLoginRecord, 'ownerUid'>
): Promise<StaffLoginUpsertResult> {
  const ref = doc(db, 'staffLogins', credentialKey);
  const payload = {
    ownerUid: user.uid,
    shopId: String(record.shopId || '').slice(0, 120),
    shopName: String(record.shopName || '').slice(0, 160),
    shopCategory: String(record.shopCategory || '').slice(0, 120),
    shopPlan: String(record.shopPlan || 'free_trial').slice(0, 40),
    shopStatus: String(record.shopStatus || 'active').slice(0, 40),
    shopExpiryDate: String(record.shopExpiryDate || '').slice(0, 40),
    shopTrialEndsAt: String(record.shopTrialEndsAt || '').slice(0, 60),
    shopAddress: String(record.shopAddress || '').slice(0, 300),
    shopPhone: String(record.shopPhone || '').slice(0, 40),
    shopGstin: String(record.shopGstin || '').slice(0, 40),
    shopInvoiceFooter: String(record.shopInvoiceFooter || '').slice(0, 240),
    staffId: String(record.staffId || '').slice(0, 120),
    staffName: String(record.staffName || '').slice(0, 120),
    staffPhone: String(record.staffPhone || '').slice(0, 40),
    roleTitle: String(record.roleTitle || 'Staff').slice(0, 120),
    department: String(record.department || 'Operations').slice(0, 120),
    loginId: String(record.loginId || '').trim().toLowerCase().slice(0, 120),
    monthlySalary: Math.max(0, Number.isFinite(Number(record.monthlySalary)) ? Number(record.monthlySalary) : 0),
    joinedDate: String(record.joinedDate || '').slice(0, 40),
    staffStatus: String(record.staffStatus || 'active').slice(0, 40),
    shiftCheckIn: String(record.shiftCheckIn || '09:30').slice(0, 20),
    shiftCheckOut: String(record.shiftCheckOut || '18:30').slice(0, 20),
    lateGraceMinutes: Math.max(0, Number.isFinite(Number(record.lateGraceMinutes)) ? Number(record.lateGraceMinutes) : 0),
    latePenaltyAmount: Math.max(0, Number.isFinite(Number(record.latePenaltyAmount)) ? Number(record.latePenaltyAmount) : 0),
    overtimeRatePerHour: Math.max(0, Number.isFinite(Number(record.overtimeRatePerHour)) ? Number(record.overtimeRatePerHour) : 0),
    syncKey: typeof record.syncKey === 'string' && /^[a-f0-9]{64}$/.test(record.syncKey) ? record.syncKey : '',
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() }, { merge: true });
    } else {
      const existingOwnerUid = String(snap.data()?.ownerUid || '');
      if (existingOwnerUid && existingOwnerUid !== user.uid) {
        return {
          ok: false,
          conflict: true,
          code: 'credential-conflict',
          error: `Login ID "${payload.loginId}" with this password is already used by another company. Change the ID or password so staff can sync.`,
        };
      }
      await updateDoc(ref, payload);
    }
    return { ok: true };
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : 'unknown';
    const message = error instanceof Error ? error.message : String(error);
    console.warn('Could not sync staff login lookup:', credentialKey, code, message);
    return { ok: false, code, error: message };
  }
}

export async function deleteStaffLoginCloud(credentialKey: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staffLogins', credentialKey));
  } catch {
    // Ignore if already removed
  }
}

export async function lookupStaffLoginCloud(
  loginId: string,
  password: string
): Promise<StaffCloudLoginRecord | null> {
  const cleanId = loginId.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanId || !cleanPass) return null;

  const credentialKey = await computeStaffCredentialKey(cleanId, cleanPass);
  try {
    const snap = await getDoc(doc(db, 'staffLogins', credentialKey));
    if (!snap.exists()) return null;
    const d = snap.data() as Partial<StaffCloudLoginRecord>;
    if (!d.staffId || !d.shopId) return null;
    return {
      ownerUid: String(d.ownerUid || ''),
      shopId: String(d.shopId),
      shopName: String(d.shopName || 'Workspace'),
      shopCategory: String(d.shopCategory || 'Kirana & General Store'),
      shopPlan: String(d.shopPlan || 'growth'),
      shopStatus: String(d.shopStatus || 'active'),
      shopExpiryDate: String(d.shopExpiryDate || ''),
      shopTrialEndsAt: String(d.shopTrialEndsAt || ''),
      shopAddress: String(d.shopAddress || ''),
      shopPhone: String(d.shopPhone || ''),
      shopGstin: String(d.shopGstin || ''),
      shopInvoiceFooter: String(d.shopInvoiceFooter || ''),
      staffId: String(d.staffId),
      staffName: String(d.staffName || 'Staff Member'),
      staffPhone: String(d.staffPhone || ''),
      roleTitle: String(d.roleTitle || 'Staff'),
      department: String(d.department || 'Operations'),
      loginId: String(d.loginId || cleanId),
      monthlySalary: Number(d.monthlySalary) || 0,
      joinedDate: String(d.joinedDate || ''),
      staffStatus: String(d.staffStatus || 'active'),
      shiftCheckIn: String(d.shiftCheckIn || '09:30'),
      shiftCheckOut: String(d.shiftCheckOut || '18:30'),
      lateGraceMinutes: Number(d.lateGraceMinutes) || 0,
      latePenaltyAmount: Number(d.latePenaltyAmount) || 0,
      overtimeRatePerHour: Number(d.overtimeRatePerHour) || 0,
      syncKey: typeof d.syncKey === 'string' && /^[a-f0-9]{64}$/.test(d.syncKey) ? d.syncKey : '',
    };
  } catch {
    return null;
  }
}

export type WorkforceCollection =
  | 'leaveRequests'
  | 'regularizationRequests'
  | 'staffClaims'
  | 'staffTasks'
  | 'staffEodReports'
  | 'announcements'
  | 'attendance'
  | 'salarySlips';

export interface WorkforceCloudItem {
  ownerUid: string;
  shopId: string;
  staffId: string;
  collection: WorkforceCollection;
  itemId: string;
  data: Record<string, unknown>;
  updatedByRole: 'admin' | 'staff';
  deleted: boolean;
  updatedAtMs: number;
}

export function generateRandomSyncKey(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function getOrCreateWorkforceChannel(
  user: User,
  shopId: string
): Promise<string> {
  const safeShopId = shopId.slice(0, 120);
  const safeDocId = toSafeDocId('workforceChannels', safeShopId);
  const channelRecRef = doc(db, 'users', user.uid, 'records', safeDocId);
  let syncKey = '';
  let recExists = false;

  // Read existing channel record — never blindly overwrite on a transient read error
  try {
    const recSnap = await getDoc(channelRecRef);
    recExists = recSnap.exists();
    if (recExists) {
      const existingData = recSnap.data()?.data as { syncKey?: unknown } | undefined;
      if (typeof existingData?.syncKey === 'string' && /^[a-f0-9]{64}$/.test(existingData.syncKey)) {
        syncKey = existingData.syncKey;
      }
    }
  } catch (error) {
    const { code, message } = extractFirebaseErrorInfo(error);
    console.error('[WorkforceChannel] Failed reading channel record:', code, message, {
      uid: user.uid,
      shopId: safeShopId,
      docId: safeDocId,
    });
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}/records/${safeDocId}`);
  }

  const persistSyncKey = async (nextKey: string, existsAlready: boolean) => {
    if (existsAlready) {
      await updateDoc(channelRecRef, {
        data: { shopId: safeShopId, syncKey: nextKey },
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const parentRef = doc(db, 'users', user.uid);
    const parentSnap = await getDoc(parentRef);
    const batch = writeBatch(db);
    if (!parentSnap.exists()) {
      const safeEmail = (user.email || '').trim().slice(0, 254);
      const safeName = (user.displayName || safeEmail.split('@')[0] || 'Owner').trim().slice(0, 120);
      batch.set(
        parentRef,
        {
          ownerId: user.uid,
          email: safeEmail,
          displayName: safeName,
          workspaceMode: 'retail_factory',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    batch.set(
      channelRecRef,
      {
        ownerId: user.uid,
        collection: 'workforceChannels',
        data: { shopId: safeShopId, syncKey: nextKey },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();
  };

  if (!syncKey) {
    syncKey = generateRandomSyncKey();
    try {
      await persistSyncKey(syncKey, recExists);
    } catch (error) {
      const { code, message } = extractFirebaseErrorInfo(error);
      console.error('[WorkforceChannel] Failed persisting channel record:', code, message, {
        uid: user.uid,
        shopId: safeShopId,
        docId: safeDocId,
      });
      // Handle race where another tab created the channel doc concurrently
      try {
        const retrySnap = await getDoc(channelRecRef);
        if (retrySnap.exists()) {
          const retryData = retrySnap.data()?.data as { syncKey?: unknown } | undefined;
          if (typeof retryData?.syncKey === 'string' && /^[a-f0-9]{64}$/.test(retryData.syncKey)) {
            syncKey = retryData.syncKey;
          } else {
            await persistSyncKey(syncKey, true);
          }
        } else {
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/records/${safeDocId}`);
        }
      } catch (retryError) {
        if (retryError instanceof Error && retryError.message.startsWith('{')) {
          throw retryError;
        }
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/records/${safeDocId}`);
      }
    }
  }

  // Ensure the shared /workforce/{syncKey} root metadata doc exists and matches this owner & shop
  const ensureRootDoc = async (candidateKey: string): Promise<'ok' | 'mismatch'> => {
    const wfRef = doc(db, 'workforce', candidateKey);
    const wfSnap = await getDoc(wfRef);
    if (!wfSnap.exists()) {
      await setDoc(
        wfRef,
        {
          ownerUid: user.uid,
          shopId: safeShopId,
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
      return 'ok';
    }
    const existing = wfSnap.data();
    if (existing?.ownerUid === user.uid && existing?.shopId === safeShopId) {
      return 'ok';
    }
    return 'mismatch';
  };

  try {
    const status = await ensureRootDoc(syncKey);
    if (status === 'mismatch') {
      const freshKey = generateRandomSyncKey();
      await persistSyncKey(freshKey, true);
      await ensureRootDoc(freshKey);
      return freshKey;
    }
  } catch (error) {
    try {
      const checkSnap = await getDoc(doc(db, 'workforce', syncKey));
      if (
        checkSnap.exists() &&
        checkSnap.data()?.ownerUid === user.uid &&
        checkSnap.data()?.shopId === safeShopId
      ) {
        return syncKey;
      }
    } catch {
      // fall through to error handler
    }
    handleFirestoreError(error, OperationType.WRITE, `workforce/${syncKey}`);
  }

  return syncKey;
}

export interface WorkforceUpsertResult {
  ok: boolean;
  code?: string;
  message?: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export interface WorkforceBatchItem {
  syncKey: string;
  ownerUid: string;
  shopId: string;
  staffId: string;
  collection: WorkforceCollection;
  rawId: string;
  data: Record<string, unknown>;
  updatedByRole: 'admin' | 'staff';
  deleted?: boolean;
  knownExists?: boolean;
}

/**
 * Writes multiple workforce records in a single Firestore writeBatch with zero extra getDoc reads.
 * Uses merge setDoc for new docs and updateDoc for known existing docs to preserve immutable fields.
 */
export async function batchUpsertWorkforceItems(
  items: WorkforceBatchItem[]
): Promise<WorkforceUpsertResult> {
  if (items.length === 0) return { ok: true };

  const CHUNK_SIZE = 300;
  try {
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const slice = items.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const item of slice) {
        if (!/^[a-f0-9]{64}$/.test(item.syncKey)) {
          return { ok: false, code: 'invalid-channel', message: 'Missing or invalid live sync key.' };
        }
        if (!VALID_ID_RE.test(item.ownerUid)) {
          return { ok: false, code: 'missing-owner', message: 'Missing company owner ID on sync channel.' };
        }
        const safeShopId = String(item.shopId || '').slice(0, 120);
        if (!safeShopId) {
          return { ok: false, code: 'missing-shop', message: 'Missing shop ID.' };
        }
        const itemId = toSafeDocId(item.collection, item.rawId);
        const ref = doc(db, 'workforce', item.syncKey, 'items', itemId);
        const sanitized = sanitizeForFirestore(item.data) as Record<string, unknown>;
        const boundedData = Object.fromEntries(Object.entries(sanitized).slice(0, 44));
        const deleted = Boolean(item.deleted);

        if (item.knownExists) {
          batch.update(ref, {
            staffId: (item.staffId || '').slice(0, 120),
            data: boundedData,
            updatedByRole: item.updatedByRole,
            deleted,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(
            ref,
            {
              ownerUid: item.ownerUid,
              shopId: safeShopId,
              staffId: (item.staffId || '').slice(0, 120),
              collection: item.collection,
              itemId,
              data: boundedData,
              updatedByRole: item.updatedByRole,
              deleted,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
      }
      await batch.commit();
    }
    return { ok: true };
  } catch (error) {
    const { code, message } = extractFirebaseErrorInfo(error);
    console.error('[Firestore] batchUpsertWorkforceItems failed:', code, message, error);
    return { ok: false, code, message };
  }
}

export async function upsertWorkforceItem(
  params: WorkforceBatchItem
): Promise<WorkforceUpsertResult> {
  return batchUpsertWorkforceItems([params]);
}

/**
 * One-time bounded getDocs fetch for workforce items — replaces continuous onSnapshot
 * listeners so daily Firestore read quota stays lean across multiple devices.
 */
export async function fetchWorkforceItemsOnce(
  syncKey: string,
  shopId: string,
  maxItems = 100
): Promise<WorkforceCloudItem[]> {
  if (!/^[a-f0-9]{64}$/.test(syncKey) || !shopId) {
    return [];
  }
  const q = query(
    collection(db, 'workforce', syncKey, 'items'),
    where('shopId', '==', shopId),
    limit(Math.min(Math.max(maxItems, 10), 250))
  );
  const snap = await getDocs(q);
  const items: WorkforceCloudItem[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    if (typeof d.collection === 'string' && d.data && typeof d.data === 'object') {
      const updatedAt = d.updatedAt as { toMillis?: () => number } | undefined;
      items.push({
        ownerUid: String(d.ownerUid || ''),
        shopId: String(d.shopId || ''),
        staffId: String(d.staffId || ''),
        collection: d.collection as WorkforceCollection,
        itemId: String(d.itemId || docSnap.id),
        data: d.data as Record<string, unknown>,
        updatedByRole: d.updatedByRole === 'admin' ? 'admin' : 'staff',
        deleted: Boolean(d.deleted),
        updatedAtMs: typeof updatedAt?.toMillis === 'function' ? updatedAt.toMillis() : 0,
      });
    }
  });
  return items;
}

export function subscribeWorkforceItems(
  syncKey: string,
  shopId: string,
  onItems: (items: WorkforceCloudItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!/^[a-f0-9]{64}$/.test(syncKey) || !shopId) {
    return () => {};
  }
  const q = query(
    collection(db, 'workforce', syncKey, 'items'),
    where('shopId', '==', shopId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: WorkforceCloudItem[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.collection === 'string' && d.data && typeof d.data === 'object') {
          const updatedAt = d.updatedAt as { toMillis?: () => number } | undefined;
          items.push({
            ownerUid: String(d.ownerUid || ''),
            shopId: String(d.shopId || ''),
            staffId: String(d.staffId || ''),
            collection: d.collection as WorkforceCollection,
            itemId: String(d.itemId || docSnap.id),
            data: d.data as Record<string, unknown>,
            updatedByRole: d.updatedByRole === 'admin' ? 'admin' : 'staff',
            deleted: Boolean(d.deleted),
            updatedAtMs: typeof updatedAt?.toMillis === 'function' ? updatedAt.toMillis() : 0,
          });
        }
      });
      onItems(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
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
  return result.user;
}

export async function sendFirebasePasswordResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function linkPasswordToCurrentUser(
  email: string,
  password: string
): Promise<{ ok: boolean; code?: string; error?: string }> {
  const current = auth.currentUser;
  if (!current) {
    return { ok: false, code: 'auth/no-current-user', error: 'No active signed-in session found.' };
  }
  const cleanEmail = email.trim().toLowerCase();
  const cleanPassword = password.trim();
  if (!cleanEmail || cleanPassword.length < 6) {
    return {
      ok: false,
      code: 'auth/weak-password',
      error: 'Please enter a password with at least 6 characters.',
    };
  }
  try {
    const credential = EmailAuthProvider.credential(cleanEmail, cleanPassword);
    await linkWithCredential(current, credential);
    return { ok: true };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : 'unknown';
    console.warn('[FirebaseAuth] Password link skipped/failed:', code, err);
    if (code === 'auth/provider-already-linked' || code === 'auth/credential-already-in-use') {
      return {
        ok: false,
        code,
        error: 'An email/password login is already linked to this account.',
      };
    }
    return { ok: false, code, error: formatFirebaseAuthError(err) };
  }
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
