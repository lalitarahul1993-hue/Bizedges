import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  batchSyncUserRecords,
  ensureFreshVerifiedToken,
  ensureUserProfileDoc,
  formatFirebaseAuthError,
  loadUserCloudData,
  resendFirebaseVerificationEmail,
  sanitizeForFirestore,
  sendFirebasePasswordResetEmail,
  signInWithEmailAuth,
  signInWithGoogleAuth,
  signOutFirebaseAuth,
  signUpWithEmailAuth,
  toSafeDocId,
  type BatchSyncItem,
  type CloudRecordCollection,
  type CloudRecordEntry,
  type FirebaseUser,
} from '../firebase';
import { useApp } from './AppContext';
import { useWorkspaceMode } from './WorkspaceModeContext';
import type {
  AttendanceRecord,
  CrmLead,
  Invoice,
  Product,
  PurchaseOrder,
  SalarySlip,
  Shop,
  StaffMember,
  Vendor,
  WorkOrder,
} from '../types';
import type {
  CaClient,
  CaComplianceTask,
  CaDocumentChecklistItem,
  CaDscRecord,
  CaRetainerInvoice,
  CaStaffMember,
  CaWorkspaceData,
  ClinicMedicine,
  ClinicPatient,
  ClinicPrescription,
  ClinicQueueEntry,
  ClinicReceipt,
  ClinicStaffMember,
  ClinicWorkspaceData,
  WorkspaceMode,
} from '../types/modes';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'needs_verification' | 'error';

interface FirebaseSyncContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  cloudStatus: CloudSyncStatus;
  cloudError: string;
  signInWithGoogle: () => Promise<{ ok: boolean; needsOnboarding?: boolean; user?: FirebaseUser; error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; needsOnboarding?: boolean; user?: FirebaseUser; error?: string }>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<{ ok: boolean; user?: FirebaseUser; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerification: () => Promise<void>;
  verifyAndSyncNow: () => Promise<void>;
  signOutAll: () => Promise<void>;
}

const FirebaseSyncContext = createContext<FirebaseSyncContextValue | undefined>(undefined);

function recordsToAppState(records: CloudRecordEntry[]) {
  const byCol = new Map<CloudRecordCollection, Record<string, unknown>[]>();
  for (const r of records) {
    const arr = byCol.get(r.collection) || [];
    arr.push(r.data);
    byCol.set(r.collection, arr);
  }

  const hasAnyRetail =
    byCol.has('shops') ||
    byCol.has('products') ||
    byCol.has('invoices') ||
    byCol.has('staff') ||
    byCol.has('attendance') ||
    byCol.has('salarySlips') ||
    byCol.has('crmLeads') ||
    byCol.has('vendors') ||
    byCol.has('purchaseOrders') ||
    byCol.has('workOrders');

  const hasAnyCa =
    byCol.has('caProfile') ||
    byCol.has('caClients') ||
    byCol.has('caTasks') ||
    byCol.has('caDocuments') ||
    byCol.has('caDscRecords') ||
    byCol.has('caInvoices') ||
    byCol.has('caStaff');

  const hasAnyClinic =
    byCol.has('clinicProfile') ||
    byCol.has('clinicPatients') ||
    byCol.has('clinicQueue') ||
    byCol.has('clinicMedicines') ||
    byCol.has('clinicPrescriptions') ||
    byCol.has('clinicReceipts') ||
    byCol.has('clinicStaff');

  return {
    hasAnyRetail,
    hasAnyCa,
    hasAnyClinic,
    retail: {
      shops: (byCol.get('shops') || []) as unknown as Shop[],
      products: (byCol.get('products') || []) as unknown as Product[],
      invoices: (byCol.get('invoices') || []) as unknown as Invoice[],
      staff: (byCol.get('staff') || []) as unknown as StaffMember[],
      attendance: (byCol.get('attendance') || []) as unknown as AttendanceRecord[],
      salarySlips: (byCol.get('salarySlips') || []) as unknown as SalarySlip[],
      crmLeads: (byCol.get('crmLeads') || []) as unknown as CrmLead[],
      vendors: (byCol.get('vendors') || []) as unknown as Vendor[],
      purchaseOrders: (byCol.get('purchaseOrders') || []) as unknown as PurchaseOrder[],
      workOrders: (byCol.get('workOrders') || []) as unknown as WorkOrder[],
    },
    caData: hasAnyCa
      ? {
          firmProfile: byCol.get('caProfile')?.[0] as unknown as CaWorkspaceData['firmProfile'] | undefined,
          clients: (byCol.get('caClients') || []) as unknown as CaClient[],
          tasks: (byCol.get('caTasks') || []) as unknown as CaComplianceTask[],
          documents: (byCol.get('caDocuments') || []) as unknown as CaDocumentChecklistItem[],
          dscRecords: (byCol.get('caDscRecords') || []) as unknown as CaDscRecord[],
          invoices: (byCol.get('caInvoices') || []) as unknown as CaRetainerInvoice[],
          staff: (byCol.get('caStaff') || []) as unknown as CaStaffMember[],
        }
      : undefined,
    clinicData: hasAnyClinic
      ? {
          clinicProfile: byCol.get('clinicProfile')?.[0] as unknown as ClinicWorkspaceData['clinicProfile'] | undefined,
          patients: (byCol.get('clinicPatients') || []) as unknown as ClinicPatient[],
          queue: (byCol.get('clinicQueue') || []) as unknown as ClinicQueueEntry[],
          medicines: (byCol.get('clinicMedicines') || []) as unknown as ClinicMedicine[],
          prescriptions: (byCol.get('clinicPrescriptions') || []) as unknown as ClinicPrescription[],
          receipts: (byCol.get('clinicReceipts') || []) as unknown as ClinicReceipt[],
          staff: (byCol.get('clinicStaff') || []) as unknown as ClinicStaffMember[],
        }
      : undefined,
  };
}

export function FirebaseSyncProvider({ children }: { children: React.ReactNode }) {
  const {
    shops,
    products,
    invoices,
    staff,
    attendance,
    salarySlips,
    crmLeads,
    vendors,
    purchaseOrders,
    workOrders,
    session,
    hydrateCloudState,
    setActiveSession,
    logout,
    pushToast,
  } = useApp();

  const { mode, caData, clinicData, hydrateModeState } = useWorkspaceMode();

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [cloudError, setCloudError] = useState('');

  // Snapshot map of what we know is already persisted in Firestore (docId -> canonical JSON)
  const syncedSnapshotRef = useRef<Map<string, string>>(new Map());
  const syncedModeRef = useRef<WorkspaceMode | null>(null);
  const initialLoadedUidRef = useRef<string | null>(null);
  const caTrackedRef = useRef(false);
  const clinicTrackedRef = useRef(false);
  const hydratingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  const buildLocalRecordMap = useCallback((): Map<
    string,
    { collection: CloudRecordCollection; data: Record<string, unknown>; hash: string }
  > => {
    const map = new Map<
      string,
      { collection: CloudRecordCollection; data: Record<string, unknown>; hash: string }
    >();

    const addList = (collectionName: CloudRecordCollection, items: Array<{ id: string }>) => {
      for (const item of items) {
        if (!item?.id) continue;
        const docId = toSafeDocId(collectionName, item.id);
        const sanitized = sanitizeForFirestore(item) as Record<string, unknown>;
        map.set(docId, {
          collection: collectionName,
          data: sanitized,
          hash: JSON.stringify(sanitized),
        });
      }
    };

    addList('shops', shops);
    addList('products', products);
    addList('invoices', invoices);
    addList('staff', staff);
    addList('attendance', attendance);
    addList('salarySlips', salarySlips);
    addList('crmLeads', crmLeads);
    addList('vendors', vendors);
    addList('purchaseOrders', purchaseOrders);
    addList('workOrders', workOrders);

    if (mode === 'ca_tax' || caTrackedRef.current) {
      caTrackedRef.current = true;
      const profId = toSafeDocId('caProfile', 'main');
      const profSanitized = sanitizeForFirestore(caData.firmProfile) as Record<string, unknown>;
      map.set(profId, {
        collection: 'caProfile',
        data: profSanitized,
        hash: JSON.stringify(profSanitized),
      });
      addList('caClients', caData.clients);
      addList('caTasks', caData.tasks);
      addList('caDocuments', caData.documents);
      addList('caDscRecords', caData.dscRecords);
      addList('caInvoices', caData.invoices);
      addList('caStaff', caData.staff);
    }

    if (mode === 'doctor_clinic' || clinicTrackedRef.current) {
      clinicTrackedRef.current = true;
      const profId = toSafeDocId('clinicProfile', 'main');
      const profSanitized = sanitizeForFirestore(clinicData.clinicProfile) as Record<string, unknown>;
      map.set(profId, {
        collection: 'clinicProfile',
        data: profSanitized,
        hash: JSON.stringify(profSanitized),
      });
      addList('clinicPatients', clinicData.patients);
      addList('clinicQueue', clinicData.queue);
      addList('clinicMedicines', clinicData.medicines);
      addList('clinicPrescriptions', clinicData.prescriptions);
      addList('clinicReceipts', clinicData.receipts);
      addList('clinicStaff', clinicData.staff);
    }

    return map;
  }, [
    shops,
    products,
    invoices,
    staff,
    attendance,
    salarySlips,
    crmLeads,
    vendors,
    purchaseOrders,
    workOrders,
    mode,
    caData,
    clinicData,
  ]);

  const hydrateForUser = useCallback(
    async (user: FirebaseUser): Promise<{ hasShop: boolean }> => {
      if (!user.emailVerified) {
        setCloudStatus('needs_verification');
        setCloudError('');
        initialLoadedUidRef.current = user.uid;
        return { hasShop: false };
      }

      const tokenVerified = await ensureFreshVerifiedToken(user);
      if (!tokenVerified) {
        setCloudStatus('needs_verification');
        setCloudError('');
        initialLoadedUidRef.current = user.uid;
        return { hasShop: false };
      }

      setCloudStatus('syncing');
      setCloudError('');
      hydratingRef.current = true;

      try {
        const { profile, records } = await loadUserCloudData(user.uid);
        const snapshot = new Map<string, string>();
        for (const r of records) {
          snapshot.set(r.docId, JSON.stringify(sanitizeForFirestore(r.data)));
        }
        syncedSnapshotRef.current = snapshot;
        syncedModeRef.current = profile?.workspaceMode || null;

        const parsed = recordsToAppState(records);
        caTrackedRef.current = parsed.hasAnyCa;
        clinicTrackedRef.current = parsed.hasAnyClinic;

        if (parsed.hasAnyRetail || parsed.hasAnyCa || parsed.hasAnyClinic) {
          const matchingShop =
            parsed.retail.shops.find(
              (s) => s.ownerEmail.toLowerCase() === (user.email || '').toLowerCase()
            ) || parsed.retail.shops[0];

          hydrateCloudState(
            parsed.hasAnyRetail ? parsed.retail : {},
            !session && matchingShop
              ? {
                  role: 'admin',
                  userId: matchingShop.id,
                  shopId: matchingShop.id,
                  name: matchingShop.ownerName,
                  emailOrId: matchingShop.ownerEmail,
                }
              : undefined
          );

          hydrateModeState({
            mode: profile?.workspaceMode,
            caData: parsed.caData,
            clinicData: parsed.clinicData,
          });
        } else {
          await ensureUserProfileDoc(user, mode);
          syncedModeRef.current = mode;
        }

        initialLoadedUidRef.current = user.uid;
        setCloudStatus('synced');
        const hasShop = parsed.retail.shops.length > 0;
        return { hasShop };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load cloud data.';
        setCloudStatus('error');
        setCloudError(msg);
        initialLoadedUidRef.current = user.uid;
        return { hasShop: false };
      } finally {
        window.setTimeout(() => {
          hydratingRef.current = false;
        }, 150);
      }
    },
    [hydrateCloudState, hydrateModeState, mode, session]
  );

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        syncedSnapshotRef.current = new Map();
        syncedModeRef.current = null;
        initialLoadedUidRef.current = null;
        caTrackedRef.current = false;
        clinicTrackedRef.current = false;
        setCloudStatus('idle');
        setCloudError('');
        setAuthReady(true);
        return;
      }

      if (initialLoadedUidRef.current !== user.uid) {
        await hydrateForUser(user);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [hydrateForUser]);

  // Debounced diff-based push to Firestore under users/{uid}/records
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    if (initialLoadedUidRef.current !== firebaseUser.uid) return;
    if (hydratingRef.current) return;

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(async () => {
      const currentMap = buildLocalRecordMap();
      const prevSnapshot = syncedSnapshotRef.current;

      const upserts: BatchSyncItem[] = [];
      const deletes: string[] = [];

      for (const [docId, entry] of currentMap.entries()) {
        const prevHash = prevSnapshot.get(docId);
        if (prevHash === undefined) {
          upserts.push({
            docId,
            collection: entry.collection,
            data: entry.data,
            isNew: true,
          });
        } else if (prevHash !== entry.hash) {
          upserts.push({
            docId,
            collection: entry.collection,
            data: entry.data,
            isNew: false,
          });
        }
      }

      for (const prevDocId of prevSnapshot.keys()) {
        if (!currentMap.has(prevDocId)) {
          deletes.push(prevDocId);
        }
      }

      const modeChanged = syncedModeRef.current !== mode;
      if (upserts.length === 0 && deletes.length === 0 && !modeChanged) {
        return;
      }

      setCloudStatus('syncing');
      try {
        if (upserts.length > 0 || deletes.length > 0) {
          await batchSyncUserRecords(firebaseUser, mode, upserts, deletes);
        }
        if (modeChanged) {
          await ensureUserProfileDoc(firebaseUser, mode);
          syncedModeRef.current = mode;
        }
        const nextSnapshot = new Map<string, string>();
        for (const [docId, entry] of currentMap.entries()) {
          nextSnapshot.set(docId, entry.hash);
        }
        syncedSnapshotRef.current = nextSnapshot;
        setCloudStatus('synced');
        setCloudError('');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Cloud sync failed.';
        setCloudStatus('error');
        setCloudError(msg);
      }
    }, 1200);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [authReady, firebaseUser, mode, buildLocalRecordMap]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const user = await signInWithGoogleAuth();
      setFirebaseUser(user);
      const { hasShop } = await hydrateForUser(user);
      return { ok: true, needsOnboarding: !hasShop, user };
    } catch (err) {
      return { ok: false, error: formatFirebaseAuthError(err) };
    }
  }, [hydrateForUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        const user = await signInWithEmailAuth(email, password);
        setFirebaseUser(user);
        const { hasShop } = await hydrateForUser(user);
        if (!user.emailVerified) {
          // Allow access to existing local shop if matching email
          const localMatch = shops.find(
            (s) => s.ownerEmail.toLowerCase() === (user.email || '').toLowerCase()
          );
          if (localMatch) {
            setActiveSession({
              role: 'admin',
              userId: localMatch.id,
              shopId: localMatch.id,
              name: localMatch.ownerName,
              emailOrId: localMatch.ownerEmail,
            });
            return { ok: true, needsOnboarding: false, user };
          }
          return { ok: true, needsOnboarding: true, user };
        }
        return { ok: true, needsOnboarding: !hasShop, user };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err) };
      }
    },
    [hydrateForUser, shops, setActiveSession]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      try {
        const user = await signUpWithEmailAuth(email, password, displayName);
        setFirebaseUser(user);
        initialLoadedUidRef.current = user.uid;
        if (!user.emailVerified) {
          setCloudStatus('needs_verification');
        }
        return { ok: true, user };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err) };
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendFirebasePasswordResetEmail(email);
      pushToast('Password reset email sent. Check your inbox.', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatFirebaseAuthError(err) };
    }
  }, [pushToast]);

  const resendVerification = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      await resendFirebaseVerificationEmail(firebaseUser);
      pushToast(`Verification email resent to ${firebaseUser.email}`, 'success');
    } catch (err) {
      pushToast(formatFirebaseAuthError(err), 'warning');
    }
  }, [firebaseUser, pushToast]);

  const verifyAndSyncNow = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      await firebaseUser.reload();
      const refreshed = auth.currentUser;
      if (refreshed && refreshed.emailVerified) {
        // Force-refresh JWT so Firestore rules see email_verified == true
        const tokenVerified = await ensureFreshVerifiedToken(refreshed);
        if (!tokenVerified) {
          pushToast(
            'Verification detected, refreshing session... please sign out and sign in once if sync pauses.',
            'warning'
          );
          return;
        }
        setFirebaseUser(refreshed);
        setCloudStatus('syncing');
        const { records: existingRecords } = await loadUserCloudData(refreshed.uid);
        const existingIds = new Set(existingRecords.map((r) => r.docId));

        const currentMap = buildLocalRecordMap();
        const upserts: BatchSyncItem[] = Array.from(currentMap.entries()).map(([docId, entry]) => ({
          docId,
          collection: entry.collection,
          data: entry.data,
          isNew: !existingIds.has(docId),
        }));
        await ensureUserProfileDoc(refreshed, mode);
        if (upserts.length > 0) {
          await batchSyncUserRecords(refreshed, mode, upserts, []);
        }
        const nextSnapshot = new Map<string, string>();
        for (const [docId, entry] of currentMap.entries()) {
          nextSnapshot.set(docId, entry.hash);
        }
        syncedSnapshotRef.current = nextSnapshot;
        syncedModeRef.current = mode;
        setCloudStatus('synced');
        setCloudError('');
        pushToast('Email verified! All your data is now synced to Firestore.', 'success');
      } else {
        pushToast('Email is not verified yet. Please click the link in your inbox first.', 'warning');
      }
    } catch (err) {
      let msg = formatFirebaseAuthError(err);
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (parsed.error) msg = parsed.error;
      } catch {
        // keep message
      }
      setCloudStatus('error');
      setCloudError(msg);
      pushToast(msg, 'warning');
    }
  }, [firebaseUser, buildLocalRecordMap, mode, pushToast]);

  const signOutAll = useCallback(async () => {
    try {
      if (auth.currentUser) {
        await signOutFirebaseAuth();
      }
    } catch {
      // ignore sign-out error
    }
    logout();
  }, [logout]);

  return (
    <FirebaseSyncContext.Provider
      value={{
        authReady,
        firebaseUser,
        cloudStatus,
        cloudError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerification,
        verifyAndSyncNow,
        signOutAll,
      }}
    >
      {children}
    </FirebaseSyncContext.Provider>
  );
}

export function useFirebaseSync() {
  const ctx = useContext(FirebaseSyncContext);
  if (!ctx) {
    throw new Error('useFirebaseSync must be used inside FirebaseSyncProvider');
  }
  return ctx;
}
