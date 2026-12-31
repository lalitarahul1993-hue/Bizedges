import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  auth,
  batchSyncUserRecords,
  batchUpsertWorkforceItems,
  canonicalStringify,
  computeStaffCredentialKey,
  consumeGoogleRedirectResult,
  deleteStaffLoginCloud,
  ensureUserProfileDoc,
  extractFirebaseErrorInfo,
  fetchWorkforceItemsOnce,
  formatFirebaseAuthError,
  getOrCreateWorkforceChannel,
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
  toSafeDocId,
  upsertStaffLoginCloud,
  type BatchSyncItem,
  type CloudRecordCollection,
  type CloudRecordEntry,
  type CloudUserProfile,
  type FirebaseUser,
  type WorkforceBatchItem,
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

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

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
  isOnline: boolean;
  refreshingCloud: boolean;
  hasMoreCloudRecords: boolean;
  lastSyncedAt: string | null;
  lastBackupAt: string | null;
  refreshFromCloud: (silent?: boolean) => Promise<void>;
  refreshIfStale: (minAgeMs?: number) => void;
  loadMoreFromCloud: () => Promise<void>;
  syncCloudBackup: () => Promise<{ ok: boolean; message: string }>;
  pendingGoogleRedirect: PendingGoogleRedirect | null;
  clearPendingGoogleRedirect: () => void;
  signInWithGoogle: () => Promise<{
    ok: boolean;
    redirecting?: boolean;
    needsOnboarding?: boolean;
    user?: FirebaseUser;
    error?: string;
  }>;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsOnboarding?: boolean; user?: FirebaseUser; error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ ok: boolean; user?: FirebaseUser; error?: string }>;
  loginStaffCloud: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAll: () => Promise<void>;
}

const FirebaseSyncContext = createContext<FirebaseSyncContextValue | undefined>(undefined);

const INITIAL_PAGE_SIZE = 200;
const PAGINATION_PAGE_SIZE = 50;
const WORKFORCE_FETCH_LIMIT = 100;

function formatClockTime(): string {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatSyncToast(prefix: string, err: unknown): string {
  const { code, message } = extractFirebaseErrorInfo(err);
  const shortMsg = message.length > 90 ? `${message.slice(0, 90)}...` : message;
  return code && code !== 'unknown'
    ? `${prefix} (${code}): ${shortMsg}`
    : `${prefix}: ${shortMsg}`;
}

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
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [refreshingCloud, setRefreshingCloud] = useState(false);
  const [hasMoreCloudRecords, setHasMoreCloudRecords] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [pendingGoogleRedirect, setPendingGoogleRedirect] = useState<PendingGoogleRedirect | null>(null);
  const [ownerSyncKeys, setOwnerSyncKeys] = useState<Record<string, string>>({});
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [hydrationDoneTick, setHydrationDoneTick] = useState(0);
  const [readyWfChannelKey, setReadyWfChannelKey] = useState('');

  // Keep latest state in refs so async handlers never read stale closures
  const shopsRef = useRef(shops);
  shopsRef.current = shops;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Deterministic canonical snapshot caches (prevent echo write-backs!)
  const syncedSnapshotRef = useRef<Map<string, string>>(new Map());
  const syncedStaffKeysRef = useRef<Map<string, string>>(new Map());
  const syncedModeRef = useRef<WorkspaceMode | null>(null);
  const knownProfileExistsRef = useRef<boolean>(false);
  const knownProfileRef = useRef<CloudUserProfile | null | undefined>(undefined);
  const lastPaginationDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const lastCloudFetchMsRef = useRef<number>(0);

  const initialLoadedUidRef = useRef<string | null>(null);
  const cloudLoadedSuccessfullyRef = useRef<string | null>(null);
  const skipDeletesOnNextPushRef = useRef(true);
  const hydrateInFlightRef = useRef<{ uid: string; promise: Promise<{ hasShop: boolean }> } | null>(null);
  const caTrackedRef = useRef(false);
  const clinicTrackedRef = useRef(false);
  const hydratingRef = useRef(false);
  const lastHydrateEndMsRef = useRef<number>(0);
  const debounceTimerRef = useRef<number | null>(null);

  const wfKnownHashesRef = useRef<Map<string, string>>(new Map());
  const wfKnownExistsRef = useRef<Set<string>>(new Set());
  const wfItemSnapshotRef = useRef<
    Map<string, { col: WorkforceCollection; rawId: string; staffId: string; shopId: string }>
  >(new Map());
  const wfReadyChannelsRef = useRef<Set<string>>(new Set());
  const wfFirstPushDoneRef = useRef<Set<string>>(new Set());
  const wfSuppressPushUntilRef = useRef<number>(0);
  const legacyDemoDeleteIdsRef = useRef<string[]>([]);
  const staffConflictWarnedRef = useRef<Set<string>>(new Set());
  const lastErrorToastMsRef = useRef<number>(0);
  const staffHealAttemptedRef = useRef<Set<string>>(new Set());
  const latestLocalWfTsRef = useRef<Map<string, number>>(new Map());

  // Track real browser connectivity ONLY (!navigator.onLine)
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const notifyErrorToast = useCallback(
    (prefix: string, err: unknown) => {
      const text = formatSyncToast(prefix, err);
      console.error(`[FirebaseSync] ${text}`, err);
      const now = Date.now();
      if (now - lastErrorToastMsRef.current > 4000) {
        lastErrorToastMsRef.current = now;
        pushToast(text, 'error');
      }
    },
    [pushToast]
  );

  // Mirror latest local workforce updatedAtMs so incoming cloud fetches never stomp newer local edits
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
          hash: canonicalStringify(sanitized),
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
    addList('crmQuotations', crmQuotations);
    addList('crmOrders', crmOrders);
    addList('crmCustomers', crmCustomers);
    addList('crmTickets', crmTickets);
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
        hash: canonicalStringify(profSanitized),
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
        hash: canonicalStringify(profSanitized),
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
    mode,
    caData,
    clinicData,
  ]);

  const applyFetchedCloudRecords = useCallback(
    (
      user: FirebaseUser,
      profile: CloudUserProfile | null,
      records: CloudRecordEntry[],
      mergeIntoSnapshot: boolean,
      forceAttachSession: boolean
    ): { hasShop: boolean } => {
      const demoDeleteIds: string[] = [];
      const cleanRecords = records.filter((r) => {
        const rawId = typeof r.data.id === 'string' ? r.data.id : undefined;
        if (isLegacyDemoRecord(r.collection, rawId)) {
          demoDeleteIds.push(r.docId);
          return false;
        }
        return true;
      });
      if (demoDeleteIds.length > 0) {
        legacyDemoDeleteIdsRef.current = [
          ...new Set([...legacyDemoDeleteIdsRef.current, ...demoDeleteIds]),
        ];
      }

      // IMPORTANT: Record canonical hashes BEFORE calling hydrateCloudState so React state
      // updates triggered by a cloud READ never echo back as Firestore WRITES!
      const nextSnapshot = mergeIntoSnapshot
        ? new Map<string, string>(syncedSnapshotRef.current)
        : new Map<string, string>();
      for (const r of cleanRecords) {
        nextSnapshot.set(r.docId, canonicalStringify(sanitizeForFirestore(r.data)));
      }
      syncedSnapshotRef.current = nextSnapshot;

      if (!mergeIntoSnapshot) {
        syncedModeRef.current = profile?.workspaceMode || null;
        knownProfileExistsRef.current = Boolean(profile);
        knownProfileRef.current = profile;
      }

      const parsed = recordsToAppState(cleanRecords);
      if (parsed.hasAnyCa) caTrackedRef.current = true;
      if (parsed.hasAnyClinic) clinicTrackedRef.current = true;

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
          mode: mergeIntoSnapshot ? undefined : profile?.workspaceMode,
          caData: parsed.caData,
          clinicData: parsed.clinicData,
        });
      } else if (adminSession) {
        setActiveSession(adminSession);
      }

      // Extract any saved workforceChannel syncKeys immediately to save extra getDoc reads later!
      const extractedSyncKeys: Record<string, string> = {};
      for (const r of cleanRecords) {
        if (r.collection === 'workforceChannels') {
          const sId = typeof r.data.shopId === 'string' ? r.data.shopId : '';
          const sKey = typeof r.data.syncKey === 'string' ? r.data.syncKey : '';
          if (sId && /^[a-f0-9]{64}$/.test(sKey)) {
            extractedSyncKeys[sId] = sKey;
          }
        }
      }
      if (Object.keys(extractedSyncKeys).length > 0) {
        setOwnerSyncKeys((prev) => ({ ...prev, ...extractedSyncKeys }));
      }

      return { hasShop: Boolean(resolvedShop) };
    },
    [hydrateCloudState, hydrateModeState, setActiveSession]
  );

  const hydrateForUser = useCallback(
    async (user: FirebaseUser, forceAttachSession = false): Promise<{ hasShop: boolean }> => {
      if (hydrateInFlightRef.current && hydrateInFlightRef.current.uid === user.uid) {
        const res = await hydrateInFlightRef.current.promise;
        if (forceAttachSession && res.hasShop) {
          const emailLower = (user.email || '').toLowerCase();
          const localMatch =
            shopsRef.current.find((s) => s.ownerEmail.toLowerCase() === emailLower) ||
            shopsRef.current[0];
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
          const { profile, records, lastDoc, hasMore } = await loadUserCloudData(user.uid, {
            pageSize: INITIAL_PAGE_SIZE,
            maxPages: 1,
          });
          lastPaginationDocRef.current = lastDoc;
          setHasMoreCloudRecords(hasMore);
          lastCloudFetchMsRef.current = Date.now();

          const { hasShop } = applyFetchedCloudRecords(
            user,
            profile,
            records,
            false,
            forceAttachSession
          );

          if (!profile) {
            await ensureUserProfileDoc(user, modeRef.current, undefined, null);
            knownProfileExistsRef.current = true;
            syncedModeRef.current = modeRef.current;
          }

          initialLoadedUidRef.current = user.uid;
          cloudLoadedSuccessfullyRef.current = user.uid;
          skipDeletesOnNextPushRef.current = true;
          setLoadedUid(user.uid);
          setCloudStatus('synced');
          const ts = formatClockTime();
          setLastSyncedAt(ts);
          setLastBackupAt(ts);
          return { hasShop };
        } catch (err) {
          const { code, message } = extractFirebaseErrorInfo(err);
          const errorLabel = code !== 'unknown' ? `${code}: ${message}` : message;
          setCloudStatus('error');
          setCloudError(errorLabel);
          notifyErrorToast('Failed to load cloud data', err);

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
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              hydratingRef.current = false;
              lastHydrateEndMsRef.current = Date.now();
              setHydrationDoneTick((n) => n + 1);
            });
          });
          hydrateInFlightRef.current = null;
        }
      })();

      hydrateInFlightRef.current = { uid: user.uid, promise: task };
      return task;
    },
    [applyFetchedCloudRecords, setActiveSession, notifyErrorToast]
  );

  // One-time getDocs fetch for workforce items (replaces heavy continuous onSnapshot listener)
  const fetchWorkforceSnapshot = useCallback(
    async (channelKey: string, silent = true): Promise<boolean> => {
      if (!channelKey) return false;
      const [shopId, syncKey] = channelKey.split('::');
      if (!shopId || !syncKey) return false;

      try {
        const items = await fetchWorkforceItemsOnce(syncKey, shopId, WORKFORCE_FETCH_LIMIT);
        const nextKnown = new Map(wfKnownHashesRef.current);
        const nextExists = new Set(wfKnownExistsRef.current);
        const nextMeta = new Map(wfItemSnapshotRef.current);

        for (const it of items) {
          const rawId = typeof it.data.id === 'string' && it.data.id ? it.data.id : it.itemId;
          const mapKey = `${shopId}::${it.collection}::${rawId}`;
          nextExists.add(mapKey);

          if (it.deleted) {
            nextKnown.set(mapKey, '__DELETED__');
            nextMeta.delete(mapKey);
          } else {
            const remoteTs = Math.max(Number(it.data.updatedAtMs) || 0, Number(it.updatedAtMs) || 0);
            const localTs = latestLocalWfTsRef.current.get(mapKey) || 0;
            nextMeta.set(mapKey, {
              col: it.collection,
              rawId,
              staffId: it.staffId,
              shopId,
            });
            if (localTs > remoteTs) {
              // Keep newer local edit queued for push
              continue;
            }
            const sanitized = sanitizeForFirestore({ ...it.data, id: rawId }) as Record<string, unknown>;
            nextKnown.set(mapKey, canonicalStringify(sanitized));
          }
        }

        wfKnownHashesRef.current = nextKnown;
        wfKnownExistsRef.current = nextExists;
        wfItemSnapshotRef.current = nextMeta;
        wfReadyChannelsRef.current.add(channelKey);
        wfSuppressPushUntilRef.current = Date.now() + 600;
        setReadyWfChannelKey(channelKey);

        if (items.length > 0) {
          mergeWorkforceItems(items);
        }
        lastCloudFetchMsRef.current = Date.now();
        setLastSyncedAt(formatClockTime());
        return true;
      } catch (err) {
        const { code, message } = extractFirebaseErrorInfo(err);
        setCloudStatus('error');
        setCloudError(code !== 'unknown' ? `${code}: ${message}` : message);
        if (!silent) {
          notifyErrorToast('Workforce fetch failed', err);
        } else {
          console.error('[FirebaseSync] Workforce fetch error:', code, message, err);
        }
        return false;
      }
    },
    [mergeWorkforceItems, notifyErrorToast]
  );

  // Consume Google redirect result on standalone browsers (e.g., mobile Chrome)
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
        knownProfileExistsRef.current = false;
        knownProfileRef.current = undefined;
        lastPaginationDocRef.current = null;
        initialLoadedUidRef.current = null;
        cloudLoadedSuccessfullyRef.current = null;
        skipDeletesOnNextPushRef.current = true;
        hydrateInFlightRef.current = null;
        caTrackedRef.current = false;
        clinicTrackedRef.current = false;
        setHasMoreCloudRecords(false);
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

  // Debounced diff-based batched push to Firestore under users/{uid}/records.
  // Compares canonical sorted-key JSON hashes so reading from Firestore NEVER echoes back!
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    if (loadedUid !== firebaseUser.uid || cloudLoadedSuccessfullyRef.current !== firebaseUser.uid) {
      return;
    }
    if (hydratingRef.current) return;

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    const cooldownRemaining = Math.max(0, 600 - (Date.now() - lastHydrateEndMsRef.current));
    const waitMs = Math.max(1500, cooldownRemaining);

    debounceTimerRef.current = window.setTimeout(async () => {
      if (cloudLoadedSuccessfullyRef.current !== firebaseUser.uid || hydratingRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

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
      // Never delete existing cloud documents on first push, when paginated records aren't all loaded,
      // or when local state unexpectedly emptied.
      const isFirstPush = skipDeletesOnNextPushRef.current;
      skipDeletesOnNextPushRef.current = false;
      const safeToDelete =
        !isFirstPush &&
        !hasMoreCloudRecords &&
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

      const pendingDemoDeletes = legacyDemoDeleteIdsRef.current;
      const allDeletes = [...new Set([...deletes, ...pendingDemoDeletes])];
      const modeChanged = syncedModeRef.current !== mode;

      if (upserts.length === 0 && allDeletes.length === 0 && !modeChanged) {
        return;
      }

      setCloudStatus('syncing');
      try {
        if (upserts.length > 0 || allDeletes.length > 0) {
          await batchSyncUserRecords(firebaseUser, mode, upserts, allDeletes, {
            knownParentExists: knownProfileExistsRef.current,
          });
          knownProfileExistsRef.current = true;
          if (pendingDemoDeletes.length > 0) {
            legacyDemoDeleteIdsRef.current = [];
          }
        }
        if (modeChanged) {
          await ensureUserProfileDoc(
            firebaseUser,
            mode,
            undefined,
            knownProfileRef.current
          );
          knownProfileExistsRef.current = true;
          if (knownProfileRef.current) {
            knownProfileRef.current = { ...knownProfileRef.current, workspaceMode: mode };
          }
          syncedModeRef.current = mode;
        }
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
        const ts = formatClockTime();
        setLastSyncedAt(ts);
        setLastBackupAt(ts);
      } catch (err) {
        const { code, message } = extractFirebaseErrorInfo(err);
        setCloudStatus('error');
        setCloudError(code !== 'unknown' ? `${code}: ${message}` : message);
        notifyErrorToast('Cloud save failed', err);
      }
    }, waitMs);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    authReady,
    firebaseUser,
    loadedUid,
    hydrationDoneTick,
    hasMoreCloudRecords,
    mode,
    buildLocalRecordMap,
    notifyErrorToast,
  ]);

  // Ensure every owner shop has a workforce syncKey channel (single pass, no retry loop)
  useEffect(() => {
    if (!authReady || !firebaseUser || shops.length === 0) return;
    if (loadedUid !== firebaseUser.uid || cloudLoadedSuccessfullyRef.current !== firebaseUser.uid) {
      return;
    }
    const missingShops = shops.filter((s) => !ownerSyncKeys[s.id]);
    if (missingShops.length === 0) return;

    let cancelled = false;
    void (async () => {
      const updates: Record<string, string> = {};
      for (const s of missingShops) {
        try {
          const key = await getOrCreateWorkforceChannel(firebaseUser, s.id);
          if (!cancelled && key) {
            updates[s.id] = key;
          }
        } catch (err) {
          notifyErrorToast('Could not initialize staff sync channel', err);
          break;
        }
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setOwnerSyncKeys((prev) => ({ ...prev, ...updates }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, loadedUid, shops, ownerSyncKeys, notifyErrorToast]);

  // Sync owner's staff login lookup entries to /staffLogins/{sha256(loginId::password)} (diffed, no retry loop)
  useEffect(() => {
    if (!authReady || !firebaseUser || hydratingRef.current) return;
    if (loadedUid !== firebaseUser.uid || cloudLoadedSuccessfullyRef.current !== firebaseUser.uid) {
      return;
    }
    if (shops.length === 0) return;

    let cancelled = false;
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
            console.error('[FirebaseSync] Channel creation failed:', err);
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
          const hash = canonicalStringify(payload);
          const prevHash = syncedStaffKeysRef.current.get(credKey);
          if (prevHash === hash) {
            nextKeys.set(credKey, hash);
          } else {
            const res = await upsertStaffLoginCloud(firebaseUser, credKey, payload);
            if (res.ok) {
              nextKeys.set(credKey, hash);
              staffConflictWarnedRef.current.delete(credKey);
            } else if (res.conflict) {
              nextKeys.set(credKey, hash);
              if (!staffConflictWarnedRef.current.has(credKey)) {
                staffConflictWarnedRef.current.add(credKey);
                pushToast(
                  res.error ||
                    `Login ID "${payload.loginId}" + password is already in use by another company.`,
                  'warning'
                );
              }
            } else {
              hadFailure = true;
              console.error('[FirebaseSync] Staff login sync failed:', res.code, res.error);
              if (prevHash) {
                nextKeys.set(credKey, prevHash);
              }
            }
          }
        } catch (err) {
          hadFailure = true;
          console.error('[FirebaseSync] Staff login sync error:', err);
        }
      }

      if (!cancelled && Object.keys(newChannelUpdates).length > 0) {
        setOwnerSyncKeys((prev) => ({ ...prev, ...newChannelUpdates }));
      }

      if (!cancelled && !hadFailure) {
        for (const oldKey of syncedStaffKeysRef.current.keys()) {
          if (!nextKeys.has(oldKey)) {
            await deleteStaffLoginCloud(oldKey);
          }
        }
      }

      syncedStaffKeysRef.current = nextKeys;
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [authReady, firebaseUser, loadedUid, hydrationDoneTick, staff, shops, ownerSyncKeys, pushToast]);

  // Self-heal stale staff sessions lacking activeStaffSync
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

  // Determine shared workforce channel key for Admin & Staff cross-device sync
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

  // One-time fetch on channel connect (NO continuous onSnapshot listener!)
  useEffect(() => {
    if (!activeChannelKey) {
      setReadyWfChannelKey('');
      return;
    }
    void fetchWorkforceSnapshot(activeChannelKey, true);
  }, [activeChannelKey, fetchWorkforceSnapshot]);

  // Batched, canonical-diffed push for workforce items (NO retry loops, NO per-item getDoc!)
  useEffect(() => {
    if (!activeChannelKey) return;
    if (readyWfChannelKey !== activeChannelKey && !wfReadyChannelsRef.current.has(activeChannelKey)) {
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const [shopId, syncKey, ownerUid, roleStr] = activeChannelKey.split('::');
    const role = roleStr === 'admin' ? 'admin' : 'staff';
    const currentStaffId = role === 'staff' ? session?.userId || '' : '';

    const delay = Math.max(400, wfSuppressPushUntilRef.current - Date.now());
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
          const hash = canonicalStringify(sanitized);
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

      const batchItems: WorkforceBatchItem[] = [];
      const hashUpdates: Array<{ mapKey: string; hash: string; meta: { col: WorkforceCollection; rawId: string; staffId: string; shopId: string } }> = [];

      for (const [mapKey, entry] of localMap.entries()) {
        if (wfKnownHashesRef.current.get(mapKey) === entry.hash) continue;
        batchItems.push({
          syncKey,
          ownerUid,
          shopId,
          staffId: entry.staffId,
          collection: entry.col,
          rawId: entry.rawId,
          data: entry.data,
          updatedByRole: role,
          deleted: false,
          knownExists: wfKnownExistsRef.current.has(mapKey),
        });
        hashUpdates.push({
          mapKey,
          hash: entry.hash,
          meta: { col: entry.col, rawId: entry.rawId, staffId: entry.staffId, shopId },
        });
      }

      const isWfFirstPush = !wfFirstPushDoneRef.current.has(activeChannelKey);
      wfFirstPushDoneRef.current.add(activeChannelKey);

      const deleteKeys: Array<{ mapKey: string; meta: { col: WorkforceCollection; rawId: string; staffId: string; shopId: string } }> = [];
      if (!isWfFirstPush) {
        const candidates: Array<{ mapKey: string; meta: { col: WorkforceCollection; rawId: string; staffId: string; shopId: string } }> = [];
        for (const [mapKey, meta] of Array.from(wfItemSnapshotRef.current.entries())) {
          if (meta.shopId !== shopId) continue;
          if (localMap.has(mapKey)) continue;
          if (role === 'staff' && (meta.col === 'salarySlips' || meta.col === 'announcements' || meta.staffId !== currentStaffId)) {
            continue;
          }
          candidates.push({ mapKey, meta });
        }
        if (candidates.length <= 10) {
          for (const c of candidates) {
            deleteKeys.push(c);
            batchItems.push({
              syncKey,
              ownerUid,
              shopId,
              staffId: c.meta.staffId,
              collection: c.meta.col,
              rawId: c.meta.rawId,
              data: { id: c.meta.rawId },
              updatedByRole: role,
              deleted: true,
              knownExists: true,
            });
          }
        }
      }

      if (batchItems.length === 0) return;

      const res = await batchUpsertWorkforceItems(batchItems);
      if (res.ok) {
        for (const u of hashUpdates) {
          wfKnownHashesRef.current.set(u.mapKey, u.hash);
          wfKnownExistsRef.current.add(u.mapKey);
          wfItemSnapshotRef.current.set(u.mapKey, u.meta);
        }
        for (const d of deleteKeys) {
          wfKnownHashesRef.current.set(d.mapKey, '__DELETED__');
          wfItemSnapshotRef.current.delete(d.mapKey);
        }
        setLastSyncedAt(formatClockTime());
      } else {
        setCloudStatus('error');
        setCloudError(res.code ? `${res.code}: ${res.message || ''}` : res.message || 'Workforce sync error');
        notifyErrorToast('Workforce sync failed', { code: res.code, message: res.message });
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    activeChannelKey,
    readyWfChannelKey,
    session?.userId,
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    attendance,
    salarySlips,
    notifyErrorToast,
  ]);

  // Manual Refresh button handler — pulls latest records from Firestore across devices
  const refreshFromCloud = useCallback(
    async (silent = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!silent) pushToast('No internet connection. Cannot refresh right now.', 'warning');
        return;
      }
      setRefreshingCloud(true);
      try {
        if (firebaseUser) {
          hydratingRef.current = true;
          const { profile, records, lastDoc, hasMore } = await loadUserCloudData(firebaseUser.uid, {
            pageSize: INITIAL_PAGE_SIZE,
            maxPages: 1,
          });
          lastPaginationDocRef.current = lastDoc;
          setHasMoreCloudRecords(hasMore);
          lastCloudFetchMsRef.current = Date.now();
          applyFetchedCloudRecords(firebaseUser, profile, records, false, false);
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              hydratingRef.current = false;
              lastHydrateEndMsRef.current = Date.now();
            });
          });
        }
        if (activeChannelKey) {
          await fetchWorkforceSnapshot(activeChannelKey, silent);
        }
        setCloudStatus('synced');
        setCloudError('');
        const ts = formatClockTime();
        setLastSyncedAt(ts);
        setLastBackupAt(ts);
        if (!silent) {
          pushToast('Refreshed latest data from cloud.', 'success');
        }
      } catch (err) {
        hydratingRef.current = false;
        const { code, message } = extractFirebaseErrorInfo(err);
        setCloudStatus('error');
        setCloudError(code !== 'unknown' ? `${code}: ${message}` : message);
        if (!silent) {
          notifyErrorToast('Refresh failed', err);
        }
      } finally {
        setRefreshingCloud(false);
      }
    },
    [firebaseUser, activeChannelKey, applyFetchedCloudRecords, fetchWorkforceSnapshot, notifyErrorToast, pushToast]
  );

  // Throttled refresh for tab switching (only reads Firestore if last sync > minAgeMs ago)
  const refreshIfStale = useCallback(
    (minAgeMs = 90_000) => {
      if (!firebaseUser && !activeChannelKey) return;
      if (refreshingCloud) return;
      if (Date.now() - lastCloudFetchMsRef.current < minAgeMs) return;
      void refreshFromCloud(true);
    },
    [firebaseUser, activeChannelKey, refreshingCloud, refreshFromCloud]
  );

  // Pagination loader for older records beyond the initial 200
  const loadMoreFromCloud = useCallback(async () => {
    if (!firebaseUser || !lastPaginationDocRef.current || !hasMoreCloudRecords) return;
    setRefreshingCloud(true);
    try {
      hydratingRef.current = true;
      const { records, lastDoc, hasMore } = await loadUserCloudData(firebaseUser.uid, {
        pageSize: PAGINATION_PAGE_SIZE,
        maxPages: 1,
        startAfterDoc: lastPaginationDocRef.current,
      });
      lastPaginationDocRef.current = lastDoc;
      setHasMoreCloudRecords(hasMore);
      if (records.length > 0) {
        applyFetchedCloudRecords(firebaseUser, null, records, true, false);
        pushToast(`Loaded ${records.length} older records from cloud.`, 'success');
      } else {
        pushToast('All cloud records are already loaded.', 'info');
      }
    } catch (err) {
      notifyErrorToast('Could not load older records', err);
    } finally {
      window.requestAnimationFrame(() => {
        hydratingRef.current = false;
        lastHydrateEndMsRef.current = Date.now();
      });
      setRefreshingCloud(false);
    }
  }, [firebaseUser, hasMoreCloudRecords, applyFetchedCloudRecords, notifyErrorToast, pushToast]);

  // Explicit Sync Now / Cloud Backup flush (CRM & all modified records via one writeBatch)
  const syncCloudBackup = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser) {
      return {
        ok: false,
        message: 'Sign in as Business Owner to sync with Firebase Firestore.',
      };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { ok: false, message: 'No internet connection.' };
    }

    const currentMap = buildLocalRecordMap();
    const upserts: BatchSyncItem[] = [];
    for (const [docId, entry] of currentMap.entries()) {
      const prevHash = syncedSnapshotRef.current.get(docId);
      if (prevHash === undefined) {
        upserts.push({ docId, collection: entry.collection, data: entry.data, isNew: true });
      } else if (prevHash !== entry.hash) {
        upserts.push({ docId, collection: entry.collection, data: entry.data, isNew: false });
      }
    }

    if (upserts.length === 0) {
      const ts = formatClockTime();
      setLastSyncedAt(ts);
      setLastBackupAt(ts);
      pushToast('All data is already synced with cloud.', 'success');
      return { ok: true, message: 'Already synced' };
    }

    setCloudStatus('syncing');
    try {
      await batchSyncUserRecords(firebaseUser, mode, upserts, [], {
        knownParentExists: knownProfileExistsRef.current,
      });
      knownProfileExistsRef.current = true;
      const nextSnap = new Map(syncedSnapshotRef.current);
      for (const item of upserts) {
        nextSnap.set(item.docId, canonicalStringify(item.data));
      }
      syncedSnapshotRef.current = nextSnap;
      setCloudStatus('synced');
      setCloudError('');
      const ts = formatClockTime();
      setLastSyncedAt(ts);
      setLastBackupAt(ts);
      pushToast(`Synced ${upserts.length} record${upserts.length === 1 ? '' : 's'} to cloud.`, 'success');
      return { ok: true, message: `Synced ${upserts.length} records` };
    } catch (err) {
      const { code, message } = extractFirebaseErrorInfo(err);
      setCloudStatus('error');
      setCloudError(code !== 'unknown' ? `${code}: ${message}` : message);
      notifyErrorToast('Cloud sync failed', err);
      return { ok: false, message: code !== 'unknown' ? `${code}: ${message}` : message };
    }
  }, [firebaseUser, mode, buildLocalRecordMap, notifyErrorToast, pushToast]);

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

  const sendPasswordReset = useCallback(
    async (email: string) => {
      try {
        await sendFirebasePasswordResetEmail(email);
        pushToast('Password reset email sent. Check your inbox.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err) };
      }
    },
    [pushToast]
  );

  const signOutAll = useCallback(async () => {
    try {
      if (auth.currentUser) {
        await signOutFirebaseAuth();
      }
    } catch {
      // ignore sign-out error
    }
    syncedSnapshotRef.current = new Map();
    syncedStaffKeysRef.current = new Map();
    wfKnownHashesRef.current = new Map();
    wfKnownExistsRef.current = new Set();
    wfItemSnapshotRef.current = new Map();
    wfReadyChannelsRef.current = new Set();
    wfFirstPushDoneRef.current = new Set();
    staffConflictWarnedRef.current = new Set();
    staffHealAttemptedRef.current = new Set();
    latestLocalWfTsRef.current = new Map();
    knownProfileExistsRef.current = false;
    knownProfileRef.current = undefined;
    lastPaginationDocRef.current = null;
    cloudLoadedSuccessfullyRef.current = null;
    skipDeletesOnNextPushRef.current = true;
    setHasMoreCloudRecords(false);
    setLastSyncedAt(null);
    setLastBackupAt(null);
    setLoadedUid(null);
    setReadyWfChannelKey('');
    setOwnerSyncKeys({});
    logout();
  }, [logout]);

  return (
    <FirebaseSyncContext.Provider
      value={{
        authReady,
        firebaseUser,
        cloudStatus,
        cloudError,
        isOnline,
        refreshingCloud,
        hasMoreCloudRecords,
        lastSyncedAt,
        lastBackupAt,
        refreshFromCloud,
        refreshIfStale,
        loadMoreFromCloud,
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
