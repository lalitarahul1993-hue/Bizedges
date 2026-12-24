import { useState } from 'react';
import { DatabaseBackup, Save, Settings2, Trash2 } from 'lucide-react';
import { useWorkspaceMode } from '../context/WorkspaceModeContext';
import { useApp } from '../context/AppContext';
import { DARK_CARD_CLS, DARK_INPUT_CLS } from '../pages/ca/caUtils';

interface ModeWorkspaceSettingsProps {
  activeMode: 'ca_tax' | 'doctor_clinic';
}

export function ModeWorkspaceSettings({ activeMode }: ModeWorkspaceSettingsProps) {
  const {
    caData,
    updateCaData,
    clearCaDemoData,
    loadCaDemoData,
    clinicData,
    updateClinicData,
    clearClinicDemoData,
    loadClinicDemoData,
  } = useWorkspaceMode();
  const { pushToast } = useApp();

  const [caForm, setCaForm] = useState(caData.firmProfile);
  const [clinicForm, setClinicForm] = useState(clinicData.clinicProfile);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSaveCa = (e: React.FormEvent) => {
    e.preventDefault();
    updateCaData((prev) => ({ ...prev, firmProfile: caForm }));
    pushToast('CA Firm profile updated', 'success');
  };

  const handleSaveClinic = (e: React.FormEvent) => {
    e.preventDefault();
    updateClinicData((prev) => ({
      ...prev,
      clinicProfile: {
        ...clinicForm,
        consultationFee: Number(clinicForm.consultationFee) || 0,
      },
    }));
    pushToast('Clinic & Doctor profile updated', 'success');
  };

  const handleClear = () => {
    if (activeMode === 'ca_tax') {
      clearCaDemoData();
      pushToast('Cleared all CA & Tax demo data. Workspace is now clean.', 'info');
    } else {
      clearClinicDemoData();
      pushToast('Cleared all Doctor & Clinic demo data. Workspace is now clean.', 'info');
    }
    setConfirmClear(false);
  };

  const handleLoadSample = () => {
    if (activeMode === 'ca_tax') {
      loadCaDemoData();
      pushToast('Loaded realistic Indian CA & Tax sample data.', 'success');
    } else {
      loadClinicDemoData();
      pushToast('Loaded realistic Indian Doctor & Clinic sample data.', 'success');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Settings2 className="w-6 h-6 text-sky-400" />
          {activeMode === 'ca_tax' ? 'Firm Profile & Settings' : 'Clinic Profile & Settings'}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {activeMode === 'ca_tax'
            ? 'Update your CA firm letterhead details, invoice UPI ID, and manage workspace data.'
            : 'Update your clinic letterhead, doctor registration, default OPD fee, and manage workspace data.'}
        </p>
      </div>

      {/* Firm / Clinic Profile Editor */}
      {activeMode === 'ca_tax' ? (
        <form onSubmit={handleSaveCa} className={`${DARK_CARD_CLS} p-5 space-y-4`}>
          <div className="text-sm font-bold text-amber-300">CA Firm Letterhead &amp; Invoice Profile</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Firm Name</label>
              <input
                value={caForm.firmName}
                onChange={(e) => setCaForm({ ...caForm, firmName: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Managing Partner</label>
              <input
                value={caForm.partnerName}
                onChange={(e) => setCaForm({ ...caForm, partnerName: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">ICAI FRN</label>
              <input
                value={caForm.frn}
                onChange={(e) => setCaForm({ ...caForm, frn: e.target.value })}
                className={`${DARK_INPUT_CLS} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Firm GSTIN</label>
              <input
                value={caForm.gstin}
                onChange={(e) => setCaForm({ ...caForm, gstin: e.target.value.toUpperCase() })}
                className={`${DARK_INPUT_CLS} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Phone</label>
              <input
                value={caForm.phone}
                onChange={(e) => setCaForm({ ...caForm, phone: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">UPI ID (for Retainer Bills)</label>
              <input
                value={caForm.upiId}
                onChange={(e) => setCaForm({ ...caForm, upiId: e.target.value })}
                className={`${DARK_INPUT_CLS} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1">Office Address</label>
              <input
                value={caForm.address}
                onChange={(e) => setCaForm({ ...caForm, address: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
            >
              <Save className="w-4 h-4" />
              Save Firm Profile
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSaveClinic} className={`${DARK_CARD_CLS} p-5 space-y-4`}>
          <div className="text-sm font-bold text-emerald-300">
            Clinic &amp; Doctor Letterhead Profile
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Clinic Name</label>
              <input
                value={clinicForm.clinicName}
                onChange={(e) => setClinicForm({ ...clinicForm, clinicName: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Doctor Name</label>
              <input
                value={clinicForm.doctorName}
                onChange={(e) => setClinicForm({ ...clinicForm, doctorName: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Qualifications</label>
              <input
                value={clinicForm.qualifications}
                onChange={(e) => setClinicForm({ ...clinicForm, qualifications: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Medical Reg. No.</label>
              <input
                value={clinicForm.regNo}
                onChange={(e) => setClinicForm({ ...clinicForm, regNo: e.target.value })}
                className={`${DARK_INPUT_CLS} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Default OPD Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={clinicForm.consultationFee}
                onChange={(e) =>
                  setClinicForm({ ...clinicForm, consultationFee: Number(e.target.value) || 0 })
                }
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Clinic Timings</label>
              <input
                value={clinicForm.timings}
                onChange={(e) => setClinicForm({ ...clinicForm, timings: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Phone</label>
              <input
                value={clinicForm.phone}
                onChange={(e) => setClinicForm({ ...clinicForm, phone: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">UPI ID</label>
              <input
                value={clinicForm.upiId}
                onChange={(e) => setClinicForm({ ...clinicForm, upiId: e.target.value })}
                className={`${DARK_INPUT_CLS} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1">Clinic Address</label>
              <input
                value={clinicForm.address}
                onChange={(e) => setClinicForm({ ...clinicForm, address: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            >
              <Save className="w-4 h-4" />
              Save Clinic Profile
            </button>
          </div>
        </form>
      )}

      {/* Demo Data Controls */}
      <div className={`${DARK_CARD_CLS} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div>
          <div className="text-sm font-bold text-white">Sample / Demo Data Management</div>
          <p className="text-xs text-slate-400 mt-1">
            Reset this workspace to start fresh with your real records, or reload Indian sample data for exploration.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-500/15 text-sky-200 border border-sky-400/35 hover:bg-sky-500/25"
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            Load Sample Data
          </button>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/35 hover:bg-rose-500/25"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Demo Data
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClear}
                className="px-3 py-2 text-xs font-bold rounded-lg bg-rose-600 text-white hover:bg-rose-500"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
