import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  batchSyncUserRecords,
  consumeGoogleRedirectResult,
  ensureFreshVerifiedToken,
  ensureUserProfileDoc,
  formatFirebaseAuthError,
  isStandaloneTopWindow,
  loadUserCloudData,
  resendFirebaseVerificationEmail,
  sanitizeForFirestore,
  sendFirebasePasswordResetEmail,
  signInWithEmailAuth,
  signInWithGoogleAuth,
  signInWithGoogleRedirectAuth,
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
  AttendanceRegularization,
  CompanyAnnouncement,
  CrmLead,
  Invoice,
  Product,
  PurchaseOrder,
  SalarySlip,
  Shop,
  StaffClaimRequest,
  StaffEodReport,
  StaffLeaveRequest,
  StaffMember,
  StaffTask,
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

export interface PendingGoogleRedirect {
  status: 'signed_in' | 'needs_onboarding';
  email?: string;
  displayName?: string;
}

interface FirebaseSyncContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  cloudStatus: CloudSyncStatus;
  cloudError: string;
  pendingGoogleRedirect: PendingGoogleRedirect | null;
  clearPendingGoogleRedirect: () => void;
  signInWithGoogle: () => Promise<{
    ok: boolean;
    redirecting?: boolean;
    needsOnboarding?: boolean;
    user?: FirebaseUser;
    error?: string;
  }>;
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
    byCol.has('workOrders') ||
    byCol.has('leaveRequests') ||
    byCol.has('regularizationRequests') ||
    byCol.has('staffClaims') ||
    byCol.has('staffTasks') ||
    byCol.has('staffEodReports') ||
    byCol.has('announcements');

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
      leaveRequests: (byCol.get('leaveRequests') || []) as unknown as StaffLeaveRequest[],
      regularizationRequests: (byCol.get('regularizationRequests') || []) as unknown as AttendanceRegularization[],
      staffClaims: (byCol.get('staffClaims') || []) as unknown as StaffClaimRequest[],
      staffTasks: (byCol.get('staffTasks') || []) as unknown as StaffTask[],
      staffEodReports: (byCol.get('staffEodReports') || []) as unknown as StaffEodReport[],
      announcements: (byCol.get('announcements') || []) as unknown as CompanyAnnouncement[],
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
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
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
  const [pendingGoogleRedirect, setPendingGoogleRedirect] = useState<PendingGoogleRedirect | null>(null);

  // Keep latest local shops & session inside refs so async auth callbacks never read stale closures
  const shopsRef = useRef(shops);
  shopsRef.current = shops;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Snapshot map of what we know is already persisted in Firestore (docId -> canonical JSON)
  const syncedSnapshotRef = useRef<Map<string, string>>(new Map());
  const syncedModeRef = useRef<WorkspaceMode | null>(null);
  const initialLoadedUidRef = useRef<string | null>(null);
  const hydrateInFlightRef = useRef<{ uid: string; promise: Promise<{ hasShop: boolean }> } | null>(null);
  const caTrackedRef = useRef(false);
  const clinicTrackedRef = useRef(false);
  const hydratingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  const clearPendingGoogleRedirect = useCallback(() => {
    setPendingGoogleRedirect(null);
  }, []);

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
    addList('leaveRequests', leaveRequests);
    addList('regularizationRequests', regularizationRequests);
    addList('staffClaims', staffClaims);
    addList('staffTasks', staffTasks);
    addList('staffEodReports', staffEodReports);
    addList('announcements', announcements);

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
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    mode,
    caData,
    clinicData,
  ]);

  const hydrateForUser = useCallback(
    async (user: FirebaseUser, forceAttachSession = false): Promise<{ hasShop: boolean }> => {
      // De-duplicate concurrent calls from onAuthStateChanged + signInWithGoogle
      if (hydrateInFlightRef.current && hydrateInFlightRef.current.uid === user.uid) {
        const res = await hydrateInFlightRef.current.promise;
        if (forceAttachSession && res.hasShop) {
          const emailLower = (user.email || '').toLowerCase();
          const localMatch = shopsRef.current.find(
            (s) => s.ownerEmail.toLowerCase() === emailLower
          ) || shopsRef.current[0];
          if (localMatch) {
            setActiveSession({
              role: 'admin',
              userId: localMatch.id,
              shopId: localMatch.id,
              name: localMatch.ownerName,
              emailOrId: localMatch.ownerEmail,
            });
          }
        }
        return res;
      }

      const task = (async (): Promise<{ hasShop: boolean }> => {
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

          const emailLower = (user.email || '').toLowerCase();
          const cloudShopMatch =
            parsed.retail.shops.find((s) => s.ownerEmail.toLowerCase() === emailLower) ||
            parsed.retail.shops[0];
          const localShopMatch = shopsRef.current.find(
            (s) => s.ownerEmail.toLowerCase() === emailLower
          );
          const resolvedShop = cloudShopMatch || localShopMatch || null;

          const shouldAttachSession =
            resolvedShop && (forceAttachSession || !sessionRef.current);

          const adminSession = shouldAttachSession
            ? {
                role: 'admin' as const,
                userId: resolvedShop.id,
                shopId: resolvedShop.id,
                name: resolvedShop.ownerName,
                emailOrId: resolvedShop.ownerEmail,
              }
            : undefined;

          if (parsed.hasAnyRetail || parsed.hasAnyCa || parsed.hasAnyClinic) {
            hydrateCloudState(parsed.hasAnyRetail ? parsed.retail : {}, adminSession);
            hydrateModeState({
              mode: profile?.workspaceMode,
              caData: parsed.caData,
              clinicData: parsed.clinicData,
            });
          } else {
            if (adminSession) {
              setActiveSession(adminSession);
            }
            await ensureUserProfileDoc(user, mode);
            syncedModeRef.current = mode;
          }

          initialLoadedUidRef.current = user.uid;
          setCloudStatus('synced');
          return { hasShop: Boolean(resolvedShop) };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to load cloud data.';
          setCloudStatus('error');
          setCloudError(msg);
          initialLoadedUidRef.current = user.uid;
          // If Firestore read failed temporarily, still recognize a matching local shop
          const localShopMatch = shopsRef.current.find(
            (s) => s.ownerEmail.toLowerCase() === (user.email || '').toLowerCase()
          );
          if (localShopMatch && forceAttachSession) {
            setActiveSession({
              role: 'admin',
              userId: localShopMatch.id,
              shopId: localShopMatch.id,
              name: localShopMatch.ownerName,
              emailOrId: localShopMatch.ownerEmail,
            });
            return { hasShop: true };
          }
          return { hasShop: false };
        } finally {
          window.setTimeout(() => {
            hydratingRef.current = false;
          }, 150);
          hydrateInFlightRef.current = null;
        }
      })();

      hydrateInFlightRef.current = { uid: user.uid, promise: task };
      return task;
    },
    [hydrateCloudState, hydrateModeState, mode, setActiveSession]
  );

  // Consume Google redirect result on standalone browsers (e.g., mobile Chrome on Vercel)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!isStandaloneTopWindow()) return;
      try {
        const redirectUser = await consumeGoogleRedirectResult();
        if (!redirectUser || cancelled) return;
        setFirebaseUser(redirectUser);
        const { hasShop } = await hydrateForUser(redirectUser, true);
        if (cancelled) return;
        if (hasShop) {
          pushToast('Signed in with Google & synced from Firestore', 'success');
          setPendingGoogleRedirect({
            status: 'signed_in',
            email: redirectUser.email || undefined,
            displayName: redirectUser.displayName || undefined,
          });
        } else {
          setPendingGoogleRedirect({
            status: 'needs_onboarding',
            email: redirectUser.email || '',
            displayName: redirectUser.displayName || '',
          });
        }
      } catch (err) {
        if (!cancelled) {
          pushToast(formatFirebaseAuthError(err), 'warning');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateForUser, pushToast]);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        syncedSnapshotRef.current = new Map();
        syncedModeRef.current = null;
        initialLoadedUidRef.current = null;
        hydrateInFlightRef.current = null;
        caTrackedRef.current = false;
        clinicTrackedRef.current = false;
        setCloudStatus('idle');
        setCloudError('');
        setAuthReady(true);
        return;
      }

      if (initialLoadedUidRef.current !== user.uid) {
        await hydrateForUser(user, false);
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
      const { hasShop } = await hydrateForUser(user, true);
      return { ok: true, needsOnboarding: !hasShop, user };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      // On standalone deployed domains (outside iframe), gracefully fall back to redirect when popups are blocked
      if (
        isStandaloneTopWindow() &&
        (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request')
      ) {
        try {
          await signInWithGoogleRedirectAuth();
          return { ok: true, redirecting: true };
        } catch (redirectErr) {
          return { ok: false, error: formatFirebaseAuthError(redirectErr) };
        }
      }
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
        pendingGoogleRedirect,
        clearPendingGoogleRedirect,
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
