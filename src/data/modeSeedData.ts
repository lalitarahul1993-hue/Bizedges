import type { CaWorkspaceData, ClinicWorkspaceData } from '../types/modes';

/**
 * Exact IDs of legacy built-in demo records so they can be stripped safely
 * without ever touching any real user-created CA or Clinic records.
 */
export const DEMO_CA_IDS = new Set<string>([
  'ca-cli-1',
  'ca-cli-2',
  'ca-cli-3',
  'ca-cli-4',
  'ca-cli-5',
  'ca-stf-1',
  'ca-stf-2',
  'ca-stf-3',
  'ca-stf-4',
  'ca-tsk-1',
  'ca-tsk-2',
  'ca-tsk-3',
  'ca-tsk-4',
  'ca-tsk-5',
  'ca-tsk-6',
  'ca-doc-1',
  'ca-doc-2',
  'ca-doc-3',
  'ca-doc-4',
  'ca-doc-5',
  'ca-dsc-1',
  'ca-dsc-2',
  'ca-dsc-3',
  'ca-dsc-4',
  'ca-inv-1',
  'ca-inv-2',
  'ca-inv-3',
]);

export const DEMO_CLINIC_IDS = new Set<string>([
  'cln-pat-1',
  'cln-pat-2',
  'cln-pat-3',
  'cln-pat-4',
  'cln-med-1',
  'cln-med-2',
  'cln-med-3',
  'cln-med-4',
  'cln-med-5',
  'cln-med-6',
  'cln-q-1',
  'cln-q-2',
  'cln-q-3',
  'cln-q-4',
  'cln-rx-1',
  'cln-rx-2',
  'cln-rec-1',
  'cln-stf-1',
  'cln-stf-2',
  'cln-stf-3',
]);

const DEMO_CA_FIRM_NAME = 'Mehta, Joshi & Associates (Chartered Accountants)';
const DEMO_CLINIC_NAME = 'Aarogya Care Multispeciality Clinic';

export function isLegacyDemoRecord(collectionName: string, rawId?: string): boolean {
  if (!rawId) return false;
  if (collectionName.startsWith('ca')) return DEMO_CA_IDS.has(rawId);
  if (collectionName.startsWith('clinic')) return DEMO_CLINIC_IDS.has(rawId);
  return false;
}

export function stripCaDemoData(data: CaWorkspaceData): CaWorkspaceData {
  const isDemoFirm = data.firmProfile.firmName === DEMO_CA_FIRM_NAME;
  return {
    firmProfile: isDemoFirm ? buildEmptyCaData().firmProfile : data.firmProfile,
    clients: data.clients.filter((c) => !DEMO_CA_IDS.has(c.id)),
    tasks: data.tasks.filter((t) => !DEMO_CA_IDS.has(t.id) && !DEMO_CA_IDS.has(t.clientId)),
    documents: data.documents.filter((d) => !DEMO_CA_IDS.has(d.id) && !DEMO_CA_IDS.has(d.clientId)),
    dscRecords: data.dscRecords.filter((d) => !DEMO_CA_IDS.has(d.id) && !DEMO_CA_IDS.has(d.clientId)),
    invoices: data.invoices.filter((i) => !DEMO_CA_IDS.has(i.id) && !DEMO_CA_IDS.has(i.clientId)),
    staff: data.staff.filter((s) => !DEMO_CA_IDS.has(s.id)),
  };
}

export function stripClinicDemoData(data: ClinicWorkspaceData): ClinicWorkspaceData {
  const isDemoClinic = data.clinicProfile.clinicName === DEMO_CLINIC_NAME;
  return {
    clinicProfile: isDemoClinic ? buildEmptyClinicData().clinicProfile : data.clinicProfile,
    patients: data.patients.filter((p) => !DEMO_CLINIC_IDS.has(p.id)),
    queue: data.queue.filter((q) => !DEMO_CLINIC_IDS.has(q.id) && !DEMO_CLINIC_IDS.has(q.patientId)),
    medicines: data.medicines.filter((m) => !DEMO_CLINIC_IDS.has(m.id)),
    prescriptions: data.prescriptions.filter(
      (r) => !DEMO_CLINIC_IDS.has(r.id) && !DEMO_CLINIC_IDS.has(r.patientId)
    ),
    receipts: data.receipts.filter(
      (r) => !DEMO_CLINIC_IDS.has(r.id) && (!r.patientId || !DEMO_CLINIC_IDS.has(r.patientId))
    ),
    staff: data.staff.filter((s) => !DEMO_CLINIC_IDS.has(s.id)),
  };
}

export function buildEmptyCaData(currentProfile?: CaWorkspaceData['firmProfile']): CaWorkspaceData {
  return {
    firmProfile: currentProfile || {
      firmName: 'My CA & Tax Advisory Firm',
      partnerName: 'Principal CA',
      frn: '',
      gstin: '',
      phone: '',
      email: '',
      address: '',
      upiId: '',
    },
    clients: [],
    tasks: [],
    documents: [],
    dscRecords: [],
    invoices: [],
    staff: [],
  };
}

export function buildEmptyClinicData(
  currentProfile?: ClinicWorkspaceData['clinicProfile']
): ClinicWorkspaceData {
  return {
    clinicProfile: currentProfile || {
      clinicName: 'My Medical Clinic',
      doctorName: 'Doctor',
      qualifications: 'MBBS',
      regNo: '',
      phone: '',
      email: '',
      address: '',
      timings: 'Mon–Sat: 10:00 AM – 7:00 PM',
      consultationFee: 500,
      upiId: '',
    },
    patients: [],
    queue: [],
    medicines: [],
    prescriptions: [],
    receipts: [],
    staff: [],
  };
}
