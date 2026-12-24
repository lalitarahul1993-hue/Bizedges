import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FilePlus2,
  MessageCircle,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Save,
  Trash2,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { ClinicPrescription, ClinicReceipt, RxMedicineItem } from '../../types/modes';
import { formatDateIN, formatINR, offsetISODate, todayISODate } from '../../utils/formatters';
import {
  CLINIC_CARD_CLS,
  CLINIC_INPUT_CLS,
  COMMON_RX_TEMPLATES,
  buildRxWhatsAppUrl,
} from './clinicUtils';

const DOSAGE_OPTIONS = ['1-0-1', '1-1-1', '1-0-0', '0-0-1', '0-1-0', '1-1-0', 'SOS', 'Once Weekly'];
const TIMING_OPTIONS: RxMedicineItem['timing'][] = [
  'After Food',
  'Before Food',
  'Empty Stomach',
  'With Food',
];
const DURATION_OPTIONS = ['3 Days', '5 Days', '7 Days', '10 Days', '15 Days', '30 Days', '4 Weeks'];

interface ClinicPrescriptionPadProps {
  initialPatientId?: string;
}

export function ClinicPrescriptionPad({ initialPatientId }: ClinicPrescriptionPadProps) {
  const { clinicData, updateClinicData } = useWorkspaceMode();
  const { pushToast, triggerPrintClinicRx } = useApp();

  const [patientId, setPatientId] = useState(
    initialPatientId || clinicData.patients[0]?.id || ''
  );
  const [chiefComplaints, setChiefComplaints] = useState('');
  const [bp, setBp] = useState('120/80');
  const [pulse, setPulse] = useState('76 bpm');
  const [temp, setTemp] = useState('98.4°F');
  const [weight, setWeight] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('Stay hydrated, take adequate rest, avoid oily/spicy food.');
  const [nextFollowUpDate, setNextFollowUpDate] = useState(offsetISODate(5));
  const [medicines, setMedicines] = useState<RxMedicineItem[]>([]);
  const [lastSavedRx, setLastSavedRx] = useState<ClinicPrescription | null>(null);

  useEffect(() => {
    if (initialPatientId) {
      setPatientId(initialPatientId);
    }
  }, [initialPatientId]);

  const selectedPatient = clinicData.patients.find((p) => p.id === patientId) || null;

  const addMedicineRow = (template?: {
    medicineId?: string;
    name: string;
    dosage: string;
    timing: RxMedicineItem['timing'];
    duration: string;
    mrp?: number;
  }) => {
    setMedicines((prev) => [
      ...prev,
      {
        id: `rxm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        medicineId: template?.medicineId,
        name: template?.name || '',
        dosage: template?.dosage || '1-0-1',
        timing: template?.timing || 'After Food',
        duration: template?.duration || '5 Days',
        quantity: 1,
        mrp: template?.mrp || 0,
      },
    ]);
  };

  const updateMedicine = (id: string, patch: Partial<RxMedicineItem>) => {
    setMedicines((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleSelectPharmacyMed = (rowId: string, value: string) => {
    const stockMed = clinicData.medicines.find((m) => m.id === value);
    if (stockMed) {
      updateMedicine(rowId, {
        medicineId: stockMed.id,
        name: stockMed.name,
        mrp: stockMed.mrp,
      });
    }
  };

  const buildRxObject = (): ClinicPrescription | null => {
    if (!selectedPatient) {
      pushToast('Please select a patient first.', 'error');
      return null;
    }
    if (!diagnosis.trim() && medicines.length === 0) {
      pushToast('Enter a diagnosis or add at least one medicine.', 'error');
      return null;
    }
    const seq = 500 + clinicData.prescriptions.length + 1;
    return {
      id: `rx-${Date.now()}`,
      rxNumber: `RX-${todayISODate().slice(0, 4)}-${seq}`,
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      patientAge: selectedPatient.age,
      patientGender: selectedPatient.gender,
      patientPhone: selectedPatient.phone,
      date: todayISODate(),
      chiefComplaints: chiefComplaints.trim(),
      vitals: { bp, pulse, temp, weight },
      diagnosis: diagnosis.trim() || 'General Consultation',
      medicines: medicines.filter((m) => m.name.trim()),
      advice: advice.trim(),
      nextFollowUpDate,
      billed: false,
    };
  };

  const savePrescription = (andPrint?: 'a4' | 'a5') => {
    const rx = buildRxObject();
    if (!rx) return;
    updateClinicData((prev) => ({ ...prev, prescriptions: [rx, ...prev.prescriptions] }));
    setLastSavedRx(rx);
    pushToast(`Prescription ${rx.rxNumber} saved to ${rx.patientName}'s EMR`, 'success');
    if (andPrint) {
      triggerPrintClinicRx(rx, clinicData.clinicProfile, andPrint);
    }
  };

  const handleDeductPharmacyAndBill = () => {
    const rx = lastSavedRx || buildRxObject();
    if (!rx) return;

    const alreadySaved = clinicData.prescriptions.some((p) => p.id === rx.id);
    const pharmacyTotal = rx.medicines.reduce((sum, m) => {
      if (m.mrp && m.mrp > 0) return sum + m.mrp * Math.max(1, m.quantity);
      const matched = clinicData.medicines.find(
        (cm) => cm.id === m.medicineId || cm.name.toLowerCase() === m.name.toLowerCase()
      );
      return sum + (matched ? matched.mrp * Math.max(1, m.quantity) : 0);
    }, 0);

    const consultFee = clinicData.clinicProfile.consultationFee || 500;
    const seq = 900 + clinicData.receipts.length + 1;
    const receipt: ClinicReceipt = {
      id: `rcp-${Date.now()}`,
      receiptNumber: `RCP-${seq}`,
      patientId: rx.patientId,
      patientName: rx.patientName,
      patientPhone: rx.patientPhone,
      date: todayISODate(),
      consultationFee: consultFee,
      pharmacyCharges: pharmacyTotal,
      labCharges: 0,
      discount: 0,
      totalAmount: consultFee + pharmacyTotal,
      paymentMode: 'UPI',
      itemsNote: `OPD + ${rx.medicines.length} prescribed items (${rx.rxNumber})`,
      rxNumber: rx.rxNumber,
    };

    updateClinicData((prev) => {
      const deductMap = new Map<string, number>();
      rx.medicines.forEach((item) => {
        const match = prev.medicines.find(
          (cm) => cm.id === item.medicineId || cm.name.toLowerCase() === item.name.toLowerCase()
        );
        if (match) {
          deductMap.set(match.id, (deductMap.get(match.id) || 0) + Math.max(1, item.quantity));
        }
      });

      return {
        ...prev,
        prescriptions: alreadySaved
          ? prev.prescriptions.map((p) => (p.id === rx.id ? { ...p, billed: true } : p))
          : [{ ...rx, billed: true }, ...prev.prescriptions],
        medicines: prev.medicines.map((cm) => {
          const dec = deductMap.get(cm.id);
          return dec ? { ...cm, quantity: Math.max(0, cm.quantity - dec) } : cm;
        }),
        receipts: [receipt, ...prev.receipts],
      };
    });

    setLastSavedRx({ ...rx, billed: true });
    pushToast(
      `Deducted pharmacy stock & created receipt ${receipt.receiptNumber} (${formatINR(receipt.totalAmount)})`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <FilePlus2 className="w-6 h-6 text-emerald-400" />
            Digital Prescription (E-Rx) Pad
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Fast prescription builder linked to Patient EMR, Clinic Pharmacy stock, Print (A4/A5), and WhatsApp.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main E-Rx Pad */}
        <div className={`xl:col-span-8 ${CLINIC_CARD_CLS} p-5 space-y-5`}>
          {/* Patient Selection */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-7">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Select Patient *
              </label>
              <select
                value={patientId}
                onChange={(e) => {
                  setPatientId(e.target.value);
                  setLastSavedRx(null);
                }}
                className={CLINIC_INPUT_CLS}
              >
                {clinicData.patients.length === 0 ? (
                  <option value="">No patients — register in Patient EMR first</option>
                ) : (
                  clinicData.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.age}Y/{p.gender} · {p.uhid} ({p.phone})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Next Follow-up Date
              </label>
              <input
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
                className={CLINIC_INPUT_CLS}
              />
            </div>
          </div>

          {selectedPatient && (
            <div className="bg-[#050C1B] border border-sky-400/15 rounded-lg p-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
              <span className="text-slate-300">
                Allergies:{' '}
                <strong
                  className={
                    selectedPatient.allergies !== 'None' ? 'text-rose-300' : 'text-emerald-300'
                  }
                >
                  {selectedPatient.allergies}
                </strong>
              </span>
              <span className="text-slate-300">
                Chronic: <strong className="text-amber-200">{selectedPatient.chronicConditions}</strong>
              </span>
              <span className="text-slate-400">Blood: {selectedPatient.bloodGroup}</span>
            </div>
          )}

          {/* Vitals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">BP (mmHg)</label>
              <input value={bp} onChange={(e) => setBp(e.target.value)} className={CLINIC_INPUT_CLS} />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Pulse</label>
              <input
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className={CLINIC_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Temp</label>
              <input
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
                className={CLINIC_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Weight</label>
              <input
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="e.g. 68 kg"
                className={CLINIC_INPUT_CLS}
              />
            </div>
          </div>

          {/* Complaints & Diagnosis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Chief Complaints
              </label>
              <textarea
                rows={2}
                value={chiefComplaints}
                onChange={(e) => setChiefComplaints(e.target.value)}
                placeholder="Fever, body ache, throat irritation..."
                className={CLINIC_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-300 mb-1">Diagnosis *</label>
              <textarea
                rows={2}
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Acute viral pharyngitis..."
                className={CLINIC_INPUT_CLS}
              />
            </div>
          </div>

          {/* Quick-Add Templates */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-sky-300">
                Quick-Add Common Medicines (1-Click)
              </span>
              <button
                type="button"
                onClick={() => addMedicineRow()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 text-xs font-semibold hover:bg-emerald-500/25"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Row
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_RX_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => addMedicineRow(tpl)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#040B18] border border-sky-400/20 text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200 transition-colors"
                >
                  + {tpl.name.split(' (')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Medicines Table */}
          <div className="space-y-2.5">
            {medicines.length === 0 ? (
              <div className="border border-dashed border-sky-400/25 rounded-lg p-6 text-center text-xs text-slate-400">
                No medicines added yet. Click any quick-add button above or &ldquo;Add Custom Row&rdquo;.
              </div>
            ) : (
              medicines.map((row, idx) => (
                <div
                  key={row.id}
                  className="bg-[#050C1B] border border-sky-400/15 rounded-lg p-3 space-y-2"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <div className="md:col-span-5 flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500 w-4">{idx + 1}.</span>
                      <input
                        value={row.name}
                        onChange={(e) => updateMedicine(row.id, { name: e.target.value })}
                        placeholder="Medicine name..."
                        className={CLINIC_INPUT_CLS}
                      />
                    </div>
                    <select
                      value=""
                      onChange={(e) => handleSelectPharmacyMed(row.id, e.target.value)}
                      className={`${CLINIC_INPUT_CLS} md:col-span-4`}
                    >
                      <option value="">Pick from Clinic Pharmacy...</option>
                      {clinicData.medicines.map((cm) => (
                        <option key={cm.id} value={cm.id}>
                          {cm.name} (Stock: {cm.quantity} · ₹{cm.mrp})
                        </option>
                      ))}
                    </select>
                    <div className="md:col-span-2 flex items-center gap-1">
                      <span className="text-[10px] text-slate-400">Qty</span>
                      <input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) =>
                          updateMedicine(row.id, { quantity: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className={CLINIC_INPUT_CLS}
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setMedicines((prev) => prev.filter((x) => x.id !== row.id))}
                        className="p-2 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pl-6">
                    <select
                      value={row.dosage}
                      onChange={(e) => updateMedicine(row.id, { dosage: e.target.value })}
                      className={CLINIC_INPUT_CLS}
                    >
                      {DOSAGE_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          Dosage: {d}
                        </option>
                      ))}
                    </select>
                    <select
                      value={row.timing}
                      onChange={(e) =>
                        updateMedicine(row.id, {
                          timing: e.target.value as RxMedicineItem['timing'],
                        })
                      }
                      className={CLINIC_INPUT_CLS}
                    >
                      {TIMING_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <select
                      value={row.duration}
                      onChange={(e) => updateMedicine(row.id, { duration: e.target.value })}
                      className={CLINIC_INPUT_CLS}
                    >
                      {DURATION_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Advice / Lifestyle Instructions
            </label>
            <textarea
              rows={2}
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              className={CLINIC_INPUT_CLS}
            />
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap gap-2.5 pt-3 border-t border-sky-400/15">
            <button
              type="button"
              onClick={() => savePrescription()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            >
              <Save className="w-4 h-4" />
              Save to EMR
            </button>
            <button
              type="button"
              onClick={() =>
                lastSavedRx
                  ? triggerPrintClinicRx(lastSavedRx, clinicData.clinicProfile, 'a4')
                  : savePrescription('a4')
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-sky-500/15 text-sky-200 border border-sky-400/35 hover:bg-sky-500/25"
            >
              <Printer className="w-4 h-4" />
              Print A4
            </button>
            <button
              type="button"
              onClick={() =>
                lastSavedRx
                  ? triggerPrintClinicRx(lastSavedRx, clinicData.clinicProfile, 'a5')
                  : savePrescription('a5')
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-sky-500/15 text-sky-200 border border-sky-400/35 hover:bg-sky-500/25"
            >
              <Printer className="w-4 h-4" />
              Print A5
            </button>
            <button
              type="button"
              onClick={handleDeductPharmacyAndBill}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30"
            >
              <ReceiptIndianRupee className="w-4 h-4" />
              Deduct from Pharmacy &amp; Bill
            </button>
            {lastSavedRx && (
              <a
                href={buildRxWhatsAppUrl(
                  lastSavedRx,
                  clinicData.clinicProfile.clinicName,
                  clinicData.clinicProfile.doctorName
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              >
                <MessageCircle className="w-4 h-4" />
                Send Rx on WhatsApp
              </a>
            )}
          </div>

          {lastSavedRx && (
            <div className="bg-emerald-500/10 border border-emerald-400/30 rounded-lg p-3 flex items-center gap-2 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Saved <strong>{lastSavedRx.rxNumber}</strong> to {lastSavedRx.patientName}&apos;s EMR.
              {lastSavedRx.billed ? ' Pharmacy stock deducted & billed.' : ''}
            </div>
          )}
        </div>

        {/* Recent Prescriptions Sidebar */}
        <div className={`xl:col-span-4 ${CLINIC_CARD_CLS} overflow-hidden`}>
          <div className="px-4 py-3.5 border-b border-sky-400/15">
            <h2 className="font-display font-bold text-sm text-white">
              Recent Prescriptions ({clinicData.prescriptions.length})
            </h2>
          </div>
          <div className="divide-y divide-sky-400/10 max-h-[600px] overflow-y-auto dark-scroll">
            {clinicData.prescriptions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No prescriptions issued yet.
              </div>
            ) : (
              clinicData.prescriptions.slice(0, 12).map((rx) => (
                <div key={rx.id} className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="font-semibold text-white">{rx.patientName}</div>
                      <div className="font-mono text-emerald-300 text-[11px]">
                        {rx.rxNumber} · {formatDateIN(rx.date)}
                      </div>
                    </div>
                    {rx.billed && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                        BILLED
                      </span>
                    )}
                  </div>
                  <div className="text-slate-300 truncate">{rx.diagnosis}</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => triggerPrintClinicRx(rx, clinicData.clinicProfile, 'a5')}
                      className="px-2 py-1 rounded bg-sky-500/15 text-sky-300 border border-sky-400/25 hover:bg-sky-500/25 text-[11px] font-semibold"
                    >
                      Print A5
                    </button>
                    <a
                      href={buildRxWhatsAppUrl(
                        rx,
                        clinicData.clinicProfile.clinicName,
                        clinicData.clinicProfile.doctorName
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 hover:bg-emerald-500/25 text-[11px] font-semibold"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
