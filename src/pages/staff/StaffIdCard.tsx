import { Building2, Clock, Phone, ShieldCheck } from 'lucide-react';
import type { Shop, StaffMember } from '../../types';
import { formatDateIN, formatTime12h } from '../../utils/formatters';

interface StaffIdCardProps {
  shop: Shop;
  staff: StaffMember;
  photoDataUrl?: string;
}

export function StaffIdCard({ shop, staff, photoDataUrl }: StaffIdCardProps) {
  const empCode = `RBE-${staff.id.slice(-5).toUpperCase()}`;

  return (
    <div className="bg-[#0B1325] text-white rounded-2xl border border-slate-800 overflow-hidden shadow-lg w-full max-w-sm">
      <div className="px-5 py-4 bg-gradient-to-r from-indigo-900 to-[#0B1325] border-b border-sky-400/25 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Building2 className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="font-display font-bold text-xs uppercase tracking-wider truncate">
            {shop.name}
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full shrink-0">
          Active Staff
        </span>
      </div>

      <div className="p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center font-display font-bold text-2xl text-sky-300 overflow-hidden shrink-0">
            {photoDataUrl ? (
              <img src={photoDataUrl} alt={staff.name} className="w-full h-full object-cover" />
            ) : (
              staff.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-lg text-white truncate">{staff.name}</div>
            <div className="text-xs text-sky-300 font-medium truncate">{staff.roleTitle}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {staff.department || 'Operations'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Staff ID</div>
            <div className="font-mono font-semibold text-white mt-0.5">{empCode}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Joined</div>
            <div className="font-medium text-white mt-0.5">{formatDateIN(staff.joinedDate)}</div>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300">
            <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="font-mono text-[11px]">+91 {staff.phone}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300">
            <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="font-mono text-[11px]">
              {formatTime12h(staff.shiftCheckIn)}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            Royal BizEdge Verified ID
          </span>
          <span className="font-mono">{staff.loginId}</span>
        </div>
      </div>
    </div>
  );
}
