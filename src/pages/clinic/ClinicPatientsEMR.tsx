import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FilePlus2,
  ListPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { BloodGroup, ClinicPatient, Gender } from '../../types/modes';
import { currentTimeHHMM, formatDateIN, todayISODate } from '../../utils/formatters';
import { CLINIC_CARD_CLS, CLINIC_INPUT_CLS } from './clinicUtils';

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

interface ClinicPatientsEMRProps {
  onStartRx: (patientId: string) => void;
}

export function ClinicPatientsEMR({ onStartRx }: ClinicPatientsEMRProps) {
  const { clinicData, updateClinicData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    age: 30,
    gender: 'Male' as Gender,
    bloodGroup: 'O+' as BloodGroup,
    allergies: 'None',
    chronicConditions: 'None',
    address: '',
  });

  const filtered = clinicData.patients.filter((p) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.uhid.toLowerCase().includes(q) ||
      p.chronicConditions.toLowerCase().includes(q)
    );
  });

  const openAdd = () => {
    setEditingId(null);
    setForm({
      name: '',
      phone: '',
      age: 30,
      gender: 'Male',
      bloodGroup: 'O+',
      allergies: 'None',
      chronicConditions: 'None',
      address: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: ClinicPatient) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      phone: p.phone,
      age: p.age,
      gender: p.gender,
      bloodGroup: p.bloodGroup,
      allergies: p.allergies,
      chronicConditions: p.chronicConditions,
      address: p.address || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      pushToast('Patient name and mobile number are required.', 'error');
      return;
    }
    if (editingId) {
      updateClinicData((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === editingId
            ? {
                ...p,
                ...form,
                name: form.name.trim(),
                phone: form.phone.trim(),
                age: Math.max(0, Number(form.age) || 0),
              }
            : p
        ),
      }));
      pushToast(`Updated patient "${form.name.trim()}"`, 'success');
    } else {
      const nextUhidNum = 1001 + clinicData.patients.length;
      const newPatient: ClinicPatient = {
        id: `pt-${Date.now()}`,
        uhid: `CLN-${nextUhidNum}`,
        name: form.name.trim(),
        phone: form.phone.trim(),
        age: Math.max(0, Number(form.age) || 0),
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        allergies: form.allergies.trim() || 'None',
        chronicConditions: form.chronicConditions.trim() || 'None',
        address: form.address.trim(),
        createdAt: todayISODate(),
      };
      updateClinicData((prev) => ({ ...prev, patients: [newPatient, ...prev.patients] }));
      pushToast(`Registered ${newPatient.name} (${newPatient.uhid})`, 'success');
    }
    setModalOpen(false);
  };

  const addToQueue = (p: ClinicPatient) => {
    const today = todayISODate();
    const todayTokens = clinicData.queue.filter((q) => q.date === today);
    const nextToken =
      todayTokens.length > 0 ? Math.max(...todayTokens.map((t) => t.tokenNumber)) + 1 : 1;
    updateClinicData((prev) => ({
      ...prev,
      queue: [
        ...prev.queue,
        {
          id: `q-${Date.now()}`,
          tokenNumber: nextToken,
          patientId: p.id,
          patientName: p.name,
          patientPhone: p.phone,
          visitType: 'Walk-in',
          reason: 'OPD Consultation',
          status: 'Waiting',
          checkedInAt: currentTimeHHMM(),
          date: today,
        },
      ],
    }));
    pushToast(`Added ${p.name} to OPD Queue as Token #${nextToken}`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <UserRound className="w-6 h-6 text-emerald-400" />
            Patient Directory &amp; EMR
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Search patients by mobile number, name, or UHID and inspect their chronological prescription timeline.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Register Patient
        </button>
      </div>

      <div className={`${CLINIC_CARD_CLS} p-4`}>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by mobile number, patient name, UHID, or chronic condition (BP, Diabetes)..."
            className={`${CLINIC_INPUT_CLS} pl-9`}
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className={`${CLINIC_CARD_CLS} p-10 text-center text-slate-400 text-sm`}>
            No patients found. Register a new patient to start building EMR records.
          </div>
        ) : (
          filtered.map((p) => {
            const visits = clinicData.prescriptions
              .filter((rx) => rx.patientId === p.id)
              .sort((a, b) => b.date.localeCompare(a.date));
            const isOpen = expandedId === p.id;
            return (
              <div key={p.id} className={`${CLINIC_CARD_CLS} overflow-hidden`}>
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        {p.uhid}
                      </span>
                      <span className="font-display font-bold text-lg text-white">{p.name}</span>
                      <span className="text-xs text-slate-400">
                        {p.age} Y · {p.gender} · Blood {p.bloodGroup}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span className="font-mono">+91 {p.phone}</span>
                      <span>
                        Allergies:{' '}
                        <strong
                          className={
                            p.allergies && p.allergies !== 'None'
                              ? 'text-rose-300'
                              : 'text-slate-400'
                          }
                        >
                          {p.allergies}
                        </strong>
                      </span>
                      <span>
                        Chronic:{' '}
                        <strong className="text-amber-200">{p.chronicConditions}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => addToQueue(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-200 border border-amber-400/35 hover:bg-amber-500/25 text-xs font-semibold"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      Add to Queue
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartRx(p.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-200 border border-emerald-400/35 hover:bg-emerald-500/25 text-xs font-semibold"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      Write E-Rx
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : p.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-200 border border-sky-400/30 hover:bg-sky-500/25 text-xs font-semibold"
                    >
                      EMR ({visits.length})
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      title="Edit Patient"
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateClinicData((prev) => ({
                          ...prev,
                          patients: prev.patients.filter((x) => x.id !== p.id),
                        }));
                        pushToast(`Deleted patient "${p.name}"`, 'info');
                      }}
                      title="Delete Patient"
                      className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/25 hover:bg-rose-500/25"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Chronological Visit & Rx Timeline */}
                {isOpen && (
                  <div className="bg-[#050C1B] border-t border-sky-400/15 p-4 sm:p-5 space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                      Past Visits &amp; Prescription History
                    </div>
                    {visits.length === 0 ? (
                      <div className="text-xs text-slate-400">
                        No past prescriptions recorded yet for {p.name}.
                      </div>
                    ) : (
                      visits.map((rx) => (
                        <div
                          key={rx.id}
                          className="bg-[#09152B] border border-sky-400/15 rounded-lg p-3.5 text-xs space-y-1.5"
                        >
                          <div className="flex flex-wrap justify-between gap-2">
                            <span className="font-mono font-bold text-emerald-300">
                              {rx.rxNumber} · {formatDateIN(rx.date)}
                            </span>
                            <span className="text-slate-400">
                              BP {rx.vitals.bp || '—'} · Pulse {rx.vitals.pulse || '—'} · Temp{' '}
                              {rx.vitals.temp || '—'}
                            </span>
                          </div>
                          <div className="text-white font-semibold">Diagnosis: {rx.diagnosis}</div>
                          <div className="text-slate-300">
                            Complaints: {rx.chiefComplaints || '—'}
                          </div>
                          <div className="text-sky-200">
                            Rx:{' '}
                            {rx.medicines
                              .map((m) => `${m.name} (${m.dosage}, ${m.duration})`)
                              .join(' • ')}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                {editingId ? 'Edit Patient Record' : 'Register New Patient'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Age (Yrs)</label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: Number(e.target.value) || 0 })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                    className={CLINIC_INPUT_CLS}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Blood Group
                  </label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) =>
                      setForm({ ...form, bloodGroup: e.target.value as BloodGroup })
                    }
                    className={CLINIC_INPUT_CLS}
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Allergies</label>
                  <input
                    value={form.allergies}
                    onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                    placeholder="e.g. Penicillin, Sulfa, None"
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Chronic Conditions (BP, Sugar, Thyroid, etc.)
                </label>
                <input
                  value={form.chronicConditions}
                  onChange={(e) => setForm({ ...form, chronicConditions: e.target.value })}
                  className={CLINIC_INPUT_CLS}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className={CLINIC_INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                >
                  {editingId ? 'Save Changes' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
