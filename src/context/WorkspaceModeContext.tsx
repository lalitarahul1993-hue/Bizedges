import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CaWorkspaceData, ClinicWorkspaceData, WorkspaceMode } from '../types/modes';
import {
  buildCaSeedData,
  buildClinicSeedData,
  buildEmptyCaData,
  buildEmptyClinicData,
} from '../data/modeSeedData';

const MODE_KEY = 'royal_bizedge_workspace_mode_v1';
const CA_DATA_KEY = 'royal_bizedge_ca_mode_data_v1';
const CLINIC_DATA_KEY = 'royal_bizedge_clinic_mode_data_v1';

function loadMode(): WorkspaceMode {
  try {
    const raw = localStorage.getItem(MODE_KEY);
    if (raw === 'retail_factory' || raw === 'ca_tax' || raw === 'doctor_clinic') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'retail_factory';
}

function loadCaData(): CaWorkspaceData {
  try {
    const raw = localStorage.getItem(CA_DATA_KEY);
    if (!raw) return buildEmptyCaData();
    const parsed = JSON.parse(raw) as Partial<CaWorkspaceData>;
    const defaults = buildEmptyCaData().firmProfile;
    return {
      firmProfile: { ...defaults, ...(parsed.firmProfile || {}) },
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      dscRecords: Array.isArray(parsed.dscRecords) ? parsed.dscRecords : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
    };
  } catch {
    return buildEmptyCaData();
  }
}

function loadClinicData(): ClinicWorkspaceData {
  try {
    const raw = localStorage.getItem(CLINIC_DATA_KEY);
    if (!raw) return buildEmptyClinicData();
    const parsed = JSON.parse(raw) as Partial<ClinicWorkspaceData>;
    const defaults = buildEmptyClinicData().clinicProfile;
    return {
      clinicProfile: { ...defaults, ...(parsed.clinicProfile || {}) },
      patients: Array.isArray(parsed.patients) ? parsed.patients : [],
      queue: Array.isArray(parsed.queue) ? parsed.queue : [],
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : [],
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
    };
  } catch {
    return buildEmptyClinicData();
  }
}

interface WorkspaceModeContextValue {
  mode: WorkspaceMode;
  setMode: (next: WorkspaceMode) => void;
  caData: CaWorkspaceData;
  updateCaData: (updater: (prev: CaWorkspaceData) => CaWorkspaceData) => void;
  clearCaDemoData: () => void;
  loadCaDemoData: () => void;
  clinicData: ClinicWorkspaceData;
  updateClinicData: (updater: (prev: ClinicWorkspaceData) => ClinicWorkspaceData) => void;
  clearClinicDemoData: () => void;
  loadClinicDemoData: () => void;
  hydrateModeState: (payload: {
    mode?: WorkspaceMode;
    caData?: Partial<CaWorkspaceData>;
    clinicData?: Partial<ClinicWorkspaceData>;
  }) => void;
}

const WorkspaceModeContext = createContext<WorkspaceModeContextValue | undefined>(undefined);

export function WorkspaceModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<WorkspaceMode>(() => loadMode());
  const [caData, setCaData] = useState<CaWorkspaceData>(() => loadCaData());
  const [clinicData, setClinicData] = useState<ClinicWorkspaceData>(() => loadClinicData());

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // ignore
    }
  }, [mode]);

  useEffect(() => {
    try {
      localStorage.setItem(CA_DATA_KEY, JSON.stringify(caData));
    } catch {
      // ignore
    }
  }, [caData]);

  useEffect(() => {
    try {
      localStorage.setItem(CLINIC_DATA_KEY, JSON.stringify(clinicData));
    } catch {
      // ignore
    }
  }, [clinicData]);

  const setMode = (next: WorkspaceMode) => {
    setModeState(next);
  };

  const updateCaData = (updater: (prev: CaWorkspaceData) => CaWorkspaceData) => {
    setCaData((prev) => updater(prev));
  };

  const clearCaDemoData = () => {
    setCaData((prev) => buildEmptyCaData(prev.firmProfile));
  };

  const loadCaDemoData = () => {
    setCaData(buildCaSeedData());
  };

  const updateClinicData = (updater: (prev: ClinicWorkspaceData) => ClinicWorkspaceData) => {
    setClinicData((prev) => updater(prev));
  };

  const clearClinicDemoData = () => {
    setClinicData((prev) => buildEmptyClinicData(prev.clinicProfile));
  };

  const loadClinicDemoData = () => {
    setClinicData(buildClinicSeedData());
  };

  const hydrateModeState = (payload: {
    mode?: WorkspaceMode;
    caData?: Partial<CaWorkspaceData>;
    clinicData?: Partial<ClinicWorkspaceData>;
  }) => {
    const mergeById = <T extends { id: string }>(remote?: T[], local?: T[]): T[] => {
      if (!remote) return local || [];
      const map = new Map<string, T>();
      for (const item of local || []) {
        if (item?.id) map.set(item.id, item);
      }
      for (const item of remote) {
        if (!item?.id) continue;
        const existing = map.get(item.id);
        map.set(item.id, existing ? { ...existing, ...item } : item);
      }
      return Array.from(map.values());
    };

    if (payload.mode) {
      setModeState(payload.mode);
    }
    if (payload.caData) {
      setCaData((prev) => ({
        firmProfile: payload.caData?.firmProfile
          ? { ...prev.firmProfile, ...payload.caData.firmProfile }
          : prev.firmProfile,
        clients: mergeById(payload.caData?.clients, prev.clients),
        tasks: mergeById(payload.caData?.tasks, prev.tasks),
        documents: mergeById(payload.caData?.documents, prev.documents),
        dscRecords: mergeById(payload.caData?.dscRecords, prev.dscRecords),
        invoices: mergeById(payload.caData?.invoices, prev.invoices),
        staff: mergeById(payload.caData?.staff, prev.staff),
      }));
    }
    if (payload.clinicData) {
      setClinicData((prev) => ({
        clinicProfile: payload.clinicData?.clinicProfile
          ? { ...prev.clinicProfile, ...payload.clinicData.clinicProfile }
          : prev.clinicProfile,
        patients: mergeById(payload.clinicData?.patients, prev.patients),
        queue: mergeById(payload.clinicData?.queue, prev.queue),
        medicines: mergeById(payload.clinicData?.medicines, prev.medicines),
        prescriptions: mergeById(payload.clinicData?.prescriptions, prev.prescriptions),
        receipts: mergeById(payload.clinicData?.receipts, prev.receipts),
        staff: mergeById(payload.clinicData?.staff, prev.staff),
      }));
    }
  };

  return (
    <WorkspaceModeContext.Provider
      value={{
        mode,
        setMode,
        caData,
        updateCaData,
        clearCaDemoData,
        loadCaDemoData,
        clinicData,
        updateClinicData,
        clearClinicDemoData,
        loadClinicDemoData,
        hydrateModeState,
      }}
    >
      {children}
    </WorkspaceModeContext.Provider>
  );
}

export function useWorkspaceMode() {
  const ctx = useContext(WorkspaceModeContext);
  if (!ctx) {
    throw new Error('useWorkspaceMode must be used inside WorkspaceModeProvider');
  }
  return ctx;
}
