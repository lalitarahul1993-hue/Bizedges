import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  batchSyncUserRecords,
  computeStaffCredentialKey,
  consumeGoogleRedirectResult,
  deleteStaffLoginCloud,
  ensureUserProfileDoc,
  formatFirebaseAuthError,
  getOrCreateWorkforceChannel,
  isQuotaExceededError,
  isStandaloneTopWindow,
  loadUserCloudData,
  lookupStaffLoginCloud,
  sanitizeForFirestore,
  sendFirebasePasswordResetEmail,
  signInWithEmailAuth,
  signInWithGoogleAuth,
  signInWithGoogleRedirectAuth,
  signOutFirebaseAuth,
  signUpWithEmailAuth,
  subscribeWorkforceItems,
  toSafeDocId,
  upsertStaffLoginCloud,
  upsertWorkforceItem,
  type BatchSyncItem,
  type CloudRecordCollection,
  type CloudRecordEntry,
  type FirebaseUser,
  type WorkforceCollection,
} from '../firebase';
import { useApp } from './AppContext';
import { useWorkspaceMode } from './WorkspaceModeContext';
import { isLegacyDemoRecord } from '../data/modeSeedData';
import type {
  AttendanceRecord,
  AttendanceRegularization,
  CompanyAnnouncement,
  CrmCustomer,
  CrmLead,
  CrmOrder,
  CrmQuotation,
  CrmSupportTicket,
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

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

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
  quotaExceeded: boolean;
  lastBackupAt: string | null;
  syncCloudBackup: () => Promise<{ ok: boolean; quotaExceeded?: boolean; message: string }>;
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
  loginStaffCloud: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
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
    byCol.has('crmQuotations') ||
    byCol.has('crmOrders') ||
    byCol.has('crmCustomers') ||
    byCol.has('crmTickets') ||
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
      crmQuotations: (byCol.get('crmQuotations') || []) as unknown as CrmQuotation[],
      crmOrders: (byCol.get('crmOrders') || []) as unknown as CrmOrder[],
      crmCustomers: (byCol.get('crmCustomers') || []) as unknown as CrmCustomer[],
      crmTickets: (byCol.get('crmTickets') || []) as unknown as CrmSupportTicket[],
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
    crmQuotations,
    crmOrders,
    crmCustomers,
    crmTickets,
    vendors,
    purchaseOrders,
    workOrders,
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    activeStaffSync,
    session,
    hydrateCloudState,
    setActiveSession,
    setActiveStaffSync,
    loginStaffFromCloud,
    mergeWorkforceItems,
    logout,
    pushToast,
  } = useApp();

  const { mode, caData, clinicData, hydrateModeState } = useWorkspaceMode();

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [cloudError, setCloudError] = useState('');
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [pendingGoogleRedirect, setPendingGoogleRedirect] = useState<PendingGoogleRedirect | null>(null);
  const [ownerSyncKeys, setOwnerSyncKeys] = useState<Record<string, string>>({});
  // Real React state mirroring hydration & realtime channel readiness so effects ALWAYS re-run reliably
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [hydrationDoneTick, setHydrationDoneTick] = useState(0);
  const [readyWfChannelKey, setReadyWfChannelKey] = useState('');
  const [wfRetryTick, setWfRetryTick] = useState(0);
  const [wfPushRetryTick, setWfPushRetryTick] = useState(0);
  const [staffSyncRetryTick, setStaffSyncRetryTick] = useState(0);

  // Keep latest local shops & session inside refs so async auth callbacks never read stale closures
  const shopsRef = useRef(shops);
  shopsRef.current = shops;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Snapshot map of what we know is already persisted in Firestore (docId -> canonical JSON)
  const syncedSnapshotRef = useRef<Map<string, string>>(new Map());
  const syncedStaffKeysRef = useRef<Map<string, string>>(new Map()); // credentialKey -> payloadHash
  const syncedModeRef = useRef<WorkspaceMode | null>(null);
  const initialLoadedUidRef = useRef<string | null>(null);
  const cloudLoadedSuccessfullyRef = useRef<string | null>(null);
  const skipDeletesOnNextPushRef = useRef(true);
  const hydrateInFlightRef = useRef<{ uid: string; promise: Promise<{ hasShop: boolean }> } | null>(null);
  const caTrackedRef = useRef(false);
  const clinicTrackedRef = useRef(false);
  const hydratingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const wfKnownHashesRef = useRef<Map<string, string>>(new Map()); // `${shopId}::${col}::${id}` -> canonical hash or '__DELETED__'
  const wfKnownUpdatedAtRef = useRef<Map<string, number>>(new Map()); // `${shopId}::${col}::${id}` -> latest updatedAtMs seen
  const wfItemSnapshotRef = useRef<Map<string, { col: WorkforceCollection; rawId: string; staffId: string; shopId: string }>>(new Map());
  const wfReadyChannelsRef = useRef<Set<string>>(new Set());
  const wfFirstPushDoneRef = useRef<Set<string>>(new Set());
  const wfSuppressPushUntilRef = useRef<number>(0);
  const legacyDemoDeleteIdsRef = useRef<string[]>([]);
  const staffConflictWarnedRef = useRef<Set<string>>(new Set());
  const lastWfErrorToastRef = useRef<number>(0);
  const staffHealAttemptedRef = useRef<Set<string>>(new Set());
  const quotaExceededRef = useRef(false);
  const quotaToastShownRef = useRef(false);

  const markQuotaExceeded = useCallback(() => {
    quotaExceededRef.current = true;
    setQuotaExceeded(true);
    setCloudStatus('offline');
    setCloudError('');
    if (!quotaToastShownRef.current) {
      quotaToastShownRef.current = true;
      pushToast('Offline/Local Mode Active - Data Saved Safely', 'warning');
    }
  }, [pushToast]);

  // Mirror latest local workforce updatedAtMs so incoming onSnapshot events never stomp newer local edits
  const latestLocalWfTsRef = useRef<Map<string, number>>(new Map());
  useEffect(() => {
    const map = new Map<string, number>();
    const addTs = (
      col: WorkforceCollection,
      items: Array<{ id: string; shopId?: string; updatedAtMs?: number }>
    ) => {
      for (const it of items) {
        if (!it?.id || !it.shopId) continue;
        const ts = Number(it.updatedAtMs) || 0;
        if (ts > 0) {
          map.set(`${it.shopId}::${col}::${it.id}`, ts);
        }
      }
    };
    addTs('leaveRequests', leaveRequests);
    addTs('regularizationRequests', regularizationRequests);
    addTs('staffClaims', staffClaims);
    addTs('staffTasks', staffTasks);
    addTs('staffEodReports', staffEodReports);
    addTs('announcements', announcements);
    addTs('attendance', attendance);
    addTs('salarySlips', salarySlips);
    latestLocalWfTsRef.current = map;
  }, [
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    attendance,
    salarySlips,
  ]);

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
    // CRM collections are strictly localStorage-first and synced via manual "Sync Cloud Backup"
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
        setCloudStatus('syncing');
        setCloudError('');
        hydratingRef.current = true;

        try {
          const { profile, records } = await loadUserCloudData(user.uid);
          const demoDeleteIds: string[] = [];
          const cleanRecords = records.filter((r) => {
            const rawId = typeof r.data.id === 'string' ? r.data.id : undefined;
            if (isLegacyDemoRecord(r.collection, rawId)) {
              demoDeleteIds.push(r.docId);
              return false;
            }
            return true;
          });
          legacyDemoDeleteIdsRef.current = demoDeleteIds;

          const snapshot = new Map<string, string>();
          for (const r of cleanRecords) {
            snapshot.set(r.docId, JSON.stringify(sanitizeForFirestore(r.data)));
          }
          syncedSnapshotRef.current = snapshot;
          syncedModeRef.current = profile?.workspaceMode || null;

          const parsed = recordsToAppState(cleanRecords);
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
          cloudLoadedSuccessfullyRef.current = user.uid;
          skipDeletesOnNextPushRef.current = true;
          setLoadedUid(user.uid);
          setCloudStatus('synced');
          return { hasShop: Boolean(resolvedShop) };
        } catch (err) {
          if (isQuotaExceededError(err)) {
            markQuotaExceeded();
          } else {
            const msg = err instanceof Error ? err.message : 'Failed to load cloud data.';
            setCloudStatus('error');
            setCloudError(msg);
          }
          // CRITICAL: Never allow outbound Firestore writes if initial cloud fetch failed.
          // Keeping cloudLoadedSuccessfullyRef null prevents stale/empty local state from overwriting cloud data.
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
          // Wait for React to commit hydrated state before allowing outbound sync checks
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              hydratingRef.current = false;
              setHydrationDoneTick((n) => n + 1);
            });
          });
          hydrateInFlightRef.current = null;
        }
      })();

      hydrateInFlightRef.current = { uid: user.uid, promise: task };
      return task;
    },
    [hydrateCloudState, hydrateModeState, mode, setActiveSession, markQuotaExceeded]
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
        cloudLoadedSuccessfullyRef.current = null;
        skipDeletesOnNextPushRef.current = true;
        hydrateInFlightRef.current = null;
        caTrackedRef.current = false;
        clinicTrackedRef.current = false;
        setOwnerSyncKeys({});
        setLoadedUid(null);
        setReadyWfChannelKey('');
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
    if (!authReady || !firebaseUser) return;
    if (loadedUid !== firebaseUser.uid || cloudLoadedSuccessfullyRef.current !== firebaseUser.uid) return;
    if (hydratingRef.current || quotaExceededRef.current) return;

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(async () => {
      if (cloudLoadedSuccessfullyRef.current !== firebaseUser.uid || hydratingRef.current || quotaExceededRef.current) return;
      const currentMap = buildLocalRecordMap();
      const prevSnapshot = syncedSnapshotRef.current;

      const upserts: BatchSyncItem[] = [];
      const candidateDeletes: string[] = [];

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

      // CRITICAL ANTI-WIPE GUARD:
      // Never delete existing cloud documents on the first push after login/reload/redeploy,
      // never delete if local state unexpectedly emptied, and block mass deletes (>20 docs at once).
      const isFirstPush = skipDeletesOnNextPushRef.current;
      skipDeletesOnNextPushRef.current = false;
      const safeToDelete =
        !isFirstPush &&
        currentMap.size > 0 &&
        !(prevSnapshot.size > 0 && currentMap.size === 0);

      if (safeToDelete) {
        for (const prevDocId of prevSnapshot.keys()) {
          if (!currentMap.has(prevDocId)) {
            candidateDeletes.push(prevDocId);
          }
        }
      }
      const deletes = candidateDeletes.length <= 20 ? candidateDeletes : [];
      if (candidateDeletes.length > 20) {
        console.warn(
          `Blocked bulk deletion of ${candidateDeletes.length} Firestore records as a safety precaution.`
        );
      }

      // Safely remove only exact hardcoded legacy CA/Clinic demo seed docs (never real user records)
      const pendingDemoDeletes = legacyDemoDeleteIdsRef.current;
      const allDeletes = [...new Set([...deletes, ...pendingDemoDeletes])];

      const modeChanged = syncedModeRef.current !== mode;
      if (upserts.length === 0 && allDeletes.length === 0 && !modeChanged) {
        return;
      }

      setCloudStatus('syncing');
      try {
        if (upserts.length > 0 || allDeletes.length > 0) {
          await batchSyncUserRecords(firebaseUser, mode, upserts, allDeletes);
          if (pendingDemoDeletes.length > 0) {
            legacyDemoDeleteIdsRef.current = [];
          }
        }
        if (modeChanged) {
          await ensureUserProfileDoc(firebaseUser, mode);
          syncedModeRef.current = mode;
        }
        // Preserve any prevSnapshot keys that were intentionally shielded from deletion
        const nextSnapshot = new Map<string, string>(prevSnapshot);
        for (const [docId, entry] of currentMap.entries()) {
          nextSnapshot.set(docId, entry.hash);
        }
        for (const deletedId of allDeletes) {
          nextSnapshot.delete(deletedId);
        }
        syncedSnapshotRef.current = nextSnapshot;
        setCloudStatus('synced');
        setCloudError('');
      } catch (err) {
        if (isQuotaExceededError(err)) {
          markQuotaExceeded();
        } else {
          const msg = err instanceof Error ? err.message : 'Cloud sync failed.';
          setCloudStatus('error');
          setCloudError(msg);
        }
      }
    }, 1200);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [authReady, firebaseUser, loadedUid, hydrationDoneTick, mode, buildLocalRecordMap]);

  // Ensure every owner shop has a real-time workforce syncKey channel (with automatic retry on transient failure)
  useEffect(() => {
    if (!authReady || !firebaseUser || shops.length === 0 || quotaExceededRef.current) return;
    if (loadedUid !== firebaseUser.uid || cloudLoadedSuccessfullyRef.current !== firebaseUser.uid) return;
    let cancelled = false;
    let retryTimer: number | undefined;

    void (async () => {
      const updates: Record<string, string> = {};
      let hadFailure = false;
      for (const s of shops) {
        if (ownerSyncKeys[s.id] || quotaExceededRef.current) continue;
        try {
          const key = await getOrCreateWorkforceChannel(firebaseUser, s.id);
          if (!cancelled && key) {
            updates[s.id] = key;
          }
        } catch (err) {
          if (isQuotaExceededError(err)) {
            markQuotaExceeded();
            return;
          }
          hadFailure = true;
          console.warn('Could not initialize workforce channel for shop:', s.id, err);
        }
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setOwnerSyncKeys((prev) => ({ ...prev, ...updates }));
      }
      if (!cancelled && hadFailure && !quotaExceededRef.current) {
        retryTimer = window.setTimeout(() => {
          setWfRetryTick((n) => n + 1);
        }, 4000);
      }
    })();

    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [authReady, firebaseUser, loadedUid, shops, ownerSyncKeys, wfRetryTick, markQuotaExceeded]);

  // Sync owner's staff login lookup entries to /staffLogins/{sha256(loginId::password)}
  // ALWAYS ensures the shop's syncKey exists first so staff never get a dead empty syncKey.
  useEffect(() => {
    if (!authReady || !firebaseUser || hydratingRef.current || quotaExceededRef.current) return;
    if (loadedUid !== firebaseUser.uid || cloudLoadedSuccessfullyRef.current !== firebaseUser.uid) return;
    if (shops.length === 0) return;

    let cancelled = false;
    let retryTimer: number | undefined;

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const nextKeys = new Map<string, string>();
      const newChannelUpdates: Record<string, string> = {};
      let hadFailure = false;

      for (const member of staff) {
        if (!member.loginId || !member.password) continue;
        const parentShop = shops.find((s) => s.id === member.shopId);
        if (!parentShop) continue;

        let shopSyncKey = ownerSyncKeys[parentShop.id] || newChannelUpdates[parentShop.id] || '';
        if (!shopSyncKey) {
          try {
            const ensuredKey = await getOrCreateWorkforceChannel(firebaseUser, parentShop.id);
            if (ensuredKey) {
              shopSyncKey = ensuredKey;
              newChannelUpdates[parentShop.id] = ensuredKey;
            }
          } catch (err) {
            hadFailure = true;
            console.warn('Could not create workforce channel before syncing staff login:', parentShop.id, err);
            continue;
          }
        }

        try {
          const credKey = await computeStaffCredentialKey(member.loginId, member.password);
          const payload = {
            shopId: parentShop.id,
            shopName: parentShop.name,
            shopCategory: parentShop.category,
            shopPlan: parentShop.plan,
            shopStatus: parentShop.status,
            shopExpiryDate: parentShop.expiryDate,
            shopTrialEndsAt: parentShop.trialEndsAt || '',
            shopAddress: parentShop.address,
            shopPhone: parentShop.phone,
            shopGstin: parentShop.gstin || '',
            shopInvoiceFooter: parentShop.invoiceFooter || '',
            staffId: member.id,
            staffName: member.name,
            staffPhone: member.phone,
            roleTitle: member.roleTitle,
            department: member.department || 'Operations',
            loginId: member.loginId.trim().toLowerCase(),
            monthlySalary: Number(member.monthlySalary) || 0,
            joinedDate: member.joinedDate,
            staffStatus: member.status,
            shiftCheckIn: member.shiftCheckIn || '09:30',
            shiftCheckOut: member.shiftCheckOut || '18:30',
            lateGraceMinutes: Math.max(0, Number(member.lateGraceMinutes) || 0),
            latePenaltyAmount: Math.max(0, Number(member.latePenaltyAmount) || 0),
            overtimeRatePerHour: Math.max(0, Number(member.overtimeRatePerHour) || 0),
            syncKey: shopSyncKey,
          };
          const hash = JSON.stringify(payload);
          const prevHash = syncedStaffKeysRef.current.get(credKey);
          if (prevHash === hash) {
            nextKeys.set(credKey, hash);
          } else {
            const res = await upsertStaffLoginCloud(firebaseUser, credKey, payload);
            if (res.ok) {
              nextKeys.set(credKey, hash);
              staffConflictWarnedRef.current.delete(credKey);
            } else if (res.conflict) {
              // Do not loop infinitely on a cross-company credential collision
              nextKeys.set(credKey, hash);
              if (!staffConflictWarnedRef.current.has(credKey)) {
                staffConflictWarnedRef.current.add(credKey);
                pushToast(
                  res.error ||
                    `Login ID "${payload.loginId}" + password is already in use by another company. Change it so staff can sync.`,
                  'warning'
                );
              }
            } else if (res.code === 'resource-exhausted' || isQuotaExceededError(res.error)) {
              markQuotaExceeded();
              return;
            } else {
              hadFailure = true;
              if (prevHash) {
                nextKeys.set(credKey, prevHash);
              }
            }
          }
        } catch {
          hadFailure = true;
        }
      }

      if (!cancelled && Object.keys(newChannelUpdates).length > 0) {
        setOwnerSyncKeys((prev) => ({ ...prev, ...newChannelUpdates }));
      }

      // Only prune removed credentials when no write failed during this cycle
      if (!cancelled && !hadFailure) {
        for (const oldKey of syncedStaffKeysRef.current.keys()) {
          if (!nextKeys.has(oldKey)) {
            await deleteStaffLoginCloud(oldKey);
          }
        }
      }

      syncedStaffKeysRef.current = nextKeys;
      if (!cancelled && hadFailure) {
        retryTimer = window.setTimeout(() => {
          setStaffSyncRetryTick((n) => n + 1);
        }, 3000);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [authReady, firebaseUser, loadedUid, hydrationDoneTick, staff, shops, ownerSyncKeys, staffSyncRetryTick, pushToast, markQuotaExceeded]);

  // Self-heal stale staff sessions (logged in before cloud sync key was stored)
  useEffect(() => {
    if (!authReady || firebaseUser || session?.role !== 'staff') return;
    const hasValidSync = Boolean(
      activeStaffSync?.syncKey &&
        /^[a-f0-9]{64}$/.test(activeStaffSync.syncKey) &&
        activeStaffSync?.ownerUid &&
        /^[a-zA-Z0-9_-]{1,128}$/.test(activeStaffSync.ownerUid) &&
        activeStaffSync?.shopId === session.shopId
    );
    if (hasValidSync) return;
    const localMember = staff.find((st) => st.id === session.userId);
    if (!localMember?.loginId || !localMember?.password) return;
    const attemptKey = `${localMember.id}::${localMember.loginId}::${localMember.password}`;
    if (staffHealAttemptedRef.current.has(attemptKey)) return;
    staffHealAttemptedRef.current.add(attemptKey);

    let cancelled = false;
    void (async () => {
      const record = await lookupStaffLoginCloud(localMember.loginId, localMember.password);
      if (
        !cancelled &&
        record?.syncKey &&
        /^[a-f0-9]{64}$/.test(record.syncKey) &&
        record.ownerUid &&
        /^[a-zA-Z0-9_-]{1,128}$/.test(record.ownerUid) &&
        record.shopId
      ) {
        setActiveStaffSync({
          syncKey: record.syncKey,
          ownerUid: record.ownerUid,
          shopId: record.shopId,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, session, activeStaffSync, staff, setActiveStaffSync]);

  // Real-time bidirectional subscription on /workforce/{syncKey}/items for both Admin and Staff.
  // Works across separate devices AND on the same browser/phone even if Admin's Firebase session is still active.
  const hasValidStaffSync = Boolean(
    activeStaffSync?.syncKey &&
      /^[a-f0-9]{64}$/.test(activeStaffSync.syncKey) &&
      activeStaffSync?.ownerUid &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(activeStaffSync.ownerUid) &&
      activeStaffSync?.shopId
  );

  const activeChannelKey =
    session?.role === 'admin' && firebaseUser && session.shopId && ownerSyncKeys[session.shopId]
      ? `${session.shopId}::${ownerSyncKeys[session.shopId]}::${firebaseUser.uid}::admin`
      : session?.role === 'staff' && hasValidStaffSync && activeStaffSync
      ? `${activeStaffSync.shopId}::${activeStaffSync.syncKey}::${activeStaffSync.ownerUid}::staff`
      : session?.role === 'staff' && firebaseUser && session.shopId && ownerSyncKeys[session.shopId]
      ? `${session.shopId}::${ownerSyncKeys[session.shopId]}::${firebaseUser.uid}::staff`
      : '';

  useEffect(() => {
    if (!activeChannelKey) {
      setReadyWfChannelKey('');
      return;
    }
    const [shopId, syncKey] = activeChannelKey.split('::');
    if (!shopId || !syncKey) return;

    let cancelled = false;
    let retryTimer: number | undefined;

    const unsub = subscribeWorkforceItems(
      syncKey,
      shopId,
      (items) => {
        if (cancelled) return;
        const nextKnown = new Map(wfKnownHashesRef.current);
        const nextUpdated = new Map(wfKnownUpdatedAtRef.current);
        const nextMeta = new Map(wfItemSnapshotRef.current);
        for (const it of items) {
          const rawId = typeof it.data.id === 'string' && it.data.id ? it.data.id : it.itemId;
          const mapKey = `${shopId}::${it.collection}::${rawId}`;
          if (it.deleted) {
            nextKnown.set(mapKey, '__DELETED__');
            nextMeta.delete(mapKey);
            nextUpdated.set(mapKey, Math.max(nextUpdated.get(mapKey) || 0, it.updatedAtMs || 0));
          } else {
            const remoteTs = Math.max(Number(it.data.updatedAtMs) || 0, Number(it.updatedAtMs) || 0);
            const localTs = latestLocalWfTsRef.current.get(mapKey) || 0;
            nextMeta.set(mapKey, {
              col: it.collection,
              rawId,
              staffId: it.staffId,
              shopId,
            });
            // Keep dirty local edits queued for push instead of letting a stale server echo win
            if (localTs > remoteTs) {
              continue;
            }
            const sanitized = sanitizeForFirestore({ ...it.data, id: rawId }) as Record<string, unknown>;
            nextKnown.set(mapKey, JSON.stringify(sanitized));
            nextUpdated.set(mapKey, remoteTs);
          }
        }
        wfKnownHashesRef.current = nextKnown;
        wfKnownUpdatedAtRef.current = nextUpdated;
        wfItemSnapshotRef.current = nextMeta;
        wfReadyChannelsRef.current.add(activeChannelKey);
        wfSuppressPushUntilRef.current = Date.now() + 120;
        // CRITICAL: Trigger React state update even when a brand-new company has 0 items!
        setReadyWfChannelKey(activeChannelKey);
        if (items.length > 0) {
          mergeWorkforceItems(items);
        }
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          markQuotaExceeded();
          return;
        }
        console.warn('Workforce realtime subscription error:', err);
        if (!cancelled && !quotaExceededRef.current) {
          retryTimer = window.setTimeout(() => {
            setWfRetryTick((n) => n + 1);
          }, 5000);
        }
      }
    );

    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      unsub();
    };
  }, [activeChannelKey, mergeWorkforceItems, wfRetryTick, markQuotaExceeded]);

  // Push local workforce changes (leaves, claims, regularizations, tasks, EODs, notices, attendance, salary slips)
  // straight to the shared real-time channel so the other device receives them immediately.
  useEffect(() => {
    if (!activeChannelKey || quotaExceededRef.current) return;
    if (readyWfChannelKey !== activeChannelKey && !wfReadyChannelsRef.current.has(activeChannelKey)) return;

    const [shopId, syncKey, ownerUid, roleStr] = activeChannelKey.split('::');
    const role = roleStr === 'admin' ? 'admin' : 'staff';
    const currentStaffId = role === 'staff' ? session?.userId || '' : '';

    let retryTimer: number | undefined;
    const delay = Math.max(120, wfSuppressPushUntilRef.current - Date.now());
    const timer = window.setTimeout(async () => {
      const localMap = new Map<
        string,
        { col: WorkforceCollection; rawId: string; staffId: string; data: Record<string, unknown>; hash: string }
      >();

      const addCol = (
        col: WorkforceCollection,
        list: Array<{ id: string; shopId?: string; staffId?: string; assignedToStaffId?: string }>,
        staffOwnedFilter = false
      ) => {
        if (role === 'staff' && col === 'salarySlips') return;
        for (const item of list) {
          if (!item?.id || item.shopId !== shopId) continue;
          const itemStaffId =
            item.staffId || item.assignedToStaffId || (role === 'staff' ? currentStaffId : '');
          if (role === 'staff' && staffOwnedFilter && itemStaffId !== currentStaffId) continue;
          const sanitized = sanitizeForFirestore(item) as Record<string, unknown>;
          const hash = JSON.stringify(sanitized);
          localMap.set(`${shopId}::${col}::${item.id}`, {
            col,
            rawId: item.id,
            staffId: itemStaffId,
            data: sanitized,
            hash,
          });
        }
      };

      addCol('leaveRequests', leaveRequests, true);
      addCol('regularizationRequests', regularizationRequests, true);
      addCol('staffClaims', staffClaims, true);
      addCol('staffTasks', staffTasks, true);
      addCol('staffEodReports', staffEodReports, true);
      addCol('attendance', attendance, true);
      addCol('announcements', announcements, false);
      if (role === 'admin') {
        addCol('salarySlips', salarySlips, false);
      }

      // 1. Upsert created or modified records; only cache hash AFTER write succeeds
      let hadWriteFailure = false;
      let firstErrorCode = '';
      for (const [mapKey, entry] of localMap.entries()) {
        const knownHash = wfKnownHashesRef.current.get(mapKey);
        if (knownHash === entry.hash) continue;
        const res = await upsertWorkforceItem({
          syncKey,
          ownerUid,
          shopId,
          staffId: entry.staffId,
          collection: entry.col,
          rawId: entry.rawId,
          data: entry.data,
          updatedByRole: role,
          deleted: false,
        });
        if (res.ok) {
          wfKnownHashesRef.current.set(mapKey, entry.hash);
          wfItemSnapshotRef.current.set(mapKey, {
            col: entry.col,
            rawId: entry.rawId,
            staffId: entry.staffId,
            shopId,
          });
        } else {
          if (res.code === 'resource-exhausted' || isQuotaExceededError(res.message)) {
            markQuotaExceeded();
            return;
          }
          hadWriteFailure = true;
          if (!firstErrorCode) firstErrorCode = res.code || 'unknown';
        }
      }
      if (hadWriteFailure && !quotaExceededRef.current) {
        const now = Date.now();
        if (now - lastWfErrorToastRef.current > 15000) {
          lastWfErrorToastRef.current = now;
          const detail =
            firstErrorCode && firstErrorCode !== 'unknown'
              ? ` (${firstErrorCode})`
              : '';
          pushToast(
            `Could not sync workforce update to cloud${detail}. Saved locally.`,
            'warning'
          );
        }
        retryTimer = window.setTimeout(() => {
          setWfPushRetryTick((n) => n + 1);
        }, 5000);
      }

      // 2. Soft-delete records removed locally (never on first push after connect, and max 10 at once)
      const isWfFirstPush = !wfFirstPushDoneRef.current.has(activeChannelKey);
      wfFirstPushDoneRef.current.add(activeChannelKey);
      if (isWfFirstPush) return;

      const wfDeletes: Array<{ mapKey: string; meta: { col: WorkforceCollection; rawId: string; staffId: string; shopId: string } }> = [];
      for (const [mapKey, meta] of Array.from(wfItemSnapshotRef.current.entries())) {
        if (meta.shopId !== shopId) continue;
        if (localMap.has(mapKey)) continue;
        if (role === 'staff') {
          if (meta.col === 'salarySlips') continue;
          if (meta.col !== 'announcements' && meta.staffId !== currentStaffId) continue;
          if (meta.col === 'announcements') continue;
        }
        wfDeletes.push({ mapKey, meta });
      }

      if (wfDeletes.length <= 10) {
        for (const { mapKey, meta } of wfDeletes) {
          const delRes = await upsertWorkforceItem({
            syncKey,
            ownerUid,
            shopId,
            staffId: meta.staffId,
            collection: meta.col,
            rawId: meta.rawId,
            data: { id: meta.rawId },
            updatedByRole: role,
            deleted: true,
          });
          if (delRes.ok) {
            wfKnownHashesRef.current.set(mapKey, '__DELETED__');
            wfItemSnapshotRef.current.delete(mapKey);
          }
        }
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [
    activeChannelKey,
    readyWfChannelKey,
    wfPushRetryTick,
    session?.userId,
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    attendance,
    salarySlips,
    pushToast,
  ]);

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
        const { hasShop } = await hydrateForUser(user, true);
        return { ok: true, needsOnboarding: !hasShop, user };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err) };
      }
    },
    [hydrateForUser]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      try {
        const user = await signUpWithEmailAuth(email, password, displayName);
        setFirebaseUser(user);
        setCloudStatus('syncing');
        // Verify cloud state is truly empty before enabling outbound writes
        await hydrateForUser(user, false);
        return { ok: true, user };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err) };
      }
    },
    [hydrateForUser]
  );

  const loginStaffCloud = useCallback(
    async (identifier: string, password: string) => {
      let record = await lookupStaffLoginCloud(identifier, password);
      if (!record) {
        return { ok: false };
      }
      // Handle rare race where staff logs in seconds after Admin created the company/staff
      if (!record.syncKey) {
        await new Promise((resolve) => window.setTimeout(resolve, 1400));
        const retried = await lookupStaffLoginCloud(identifier, password);
        if (retried) {
          record = retried;
        }
      }
      const res = loginStaffFromCloud(record, password);
      if (res.ok && !record.syncKey) {
        pushToast(
          'Live sync channel is still initializing. Please ask Admin to refresh once, then re-login.',
          'warning'
        );
      }
      return res;
    },
    [loginStaffFromCloud, pushToast]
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

  const signOutAll = useCallback(async () => {
    try {
      if (auth.currentUser) {
        await signOutFirebaseAuth();
      }
    } catch {
      // ignore sign-out error
    }
    syncedStaffKeysRef.current = new Map();
    wfKnownHashesRef.current = new Map();
    wfKnownUpdatedAtRef.current = new Map();
    wfItemSnapshotRef.current = new Map();
    wfReadyChannelsRef.current = new Set();
    wfFirstPushDoneRef.current = new Set();
    staffConflictWarnedRef.current = new Set();
    staffHealAttemptedRef.current = new Set();
    latestLocalWfTsRef.current = new Map();
    cloudLoadedSuccessfullyRef.current = null;
    skipDeletesOnNextPushRef.current = true;
    quotaExceededRef.current = false;
    quotaToastShownRef.current = false;
    setQuotaExceeded(false);
    setLastBackupAt(null);
    setLoadedUid(null);
    setReadyWfChannelKey('');
    setOwnerSyncKeys({});
    logout();
  }, [logout]);

  const syncCloudBackup = useCallback(async (): Promise<{
    ok: boolean;
    quotaExceeded?: boolean;
    message: string;
  }> => {
    if (!firebaseUser) {
      return {
        ok: false,
        message: 'Saved safely in local storage. Sign in as Business Owner to back up to cloud.',
      };
    }

    const crmUpserts: BatchSyncItem[] = [];
    const addCrmList = (col: CloudRecordCollection, items: Array<{ id: string }>) => {
      for (const item of items) {
        if (!item?.id) continue;
        const docId = toSafeDocId(col, item.id);
        const sanitized = sanitizeForFirestore(item) as Record<string, unknown>;
        const hash = JSON.stringify(sanitized);
        if (syncedSnapshotRef.current.get(docId) === hash) continue;
        crmUpserts.push({
          docId,
          collection: col,
          data: sanitized,
          isNew: !syncedSnapshotRef.current.has(docId),
        });
      }
    };

    addCrmList('crmLeads', crmLeads);
    addCrmList('crmQuotations', crmQuotations);
    addCrmList('crmOrders', crmOrders);
    addCrmList('crmCustomers', crmCustomers);
    addCrmList('crmTickets', crmTickets);

    if (crmUpserts.length === 0) {
      const ts = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      setLastBackupAt(ts);
      pushToast('CRM cloud backup is already up to date.', 'success');
      return { ok: true, message: 'Already up to date' };
    }

    setCloudStatus('syncing');
    try {
      await batchSyncUserRecords(firebaseUser, mode, crmUpserts, []);
      const nextSnap = new Map(syncedSnapshotRef.current);
      for (const item of crmUpserts) {
        nextSnap.set(item.docId, JSON.stringify(item.data));
      }
      syncedSnapshotRef.current = nextSnap;
      quotaExceededRef.current = false;
      quotaToastShownRef.current = false;
      setQuotaExceeded(false);
      setCloudStatus('synced');
      setCloudError('');
      const ts = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      setLastBackupAt(ts);
      pushToast(`Backed up ${crmUpserts.length} CRM record${crmUpserts.length === 1 ? '' : 's'} to cloud.`, 'success');
      return { ok: true, message: `Backed up ${crmUpserts.length} records` };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        markQuotaExceeded();
        return {
          ok: false,
          quotaExceeded: true,
          message: 'Offline/Local Mode Active - Data Saved Safely',
        };
      }
      const msg = err instanceof Error ? err.message : 'Backup failed';
      setCloudStatus('offline');
      pushToast('Cloud backup unavailable — all CRM data is saved safely locally.', 'warning');
      return { ok: false, message: msg };
    }
  }, [firebaseUser, mode, crmLeads, crmQuotations, crmOrders, crmCustomers, crmTickets, markQuotaExceeded, pushToast]);

  return (
    <FirebaseSyncContext.Provider
      value={{
        authReady,
        firebaseUser,
        cloudStatus,
        cloudError,
        quotaExceeded,
        lastBackupAt,
        syncCloudBackup,
        pendingGoogleRedirect,
        clearPendingGoogleRedirect,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        loginStaffCloud,
        sendPasswordReset,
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
