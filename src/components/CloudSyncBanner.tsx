import React from 'react';
import { AlertCircle, HardDrive } from 'lucide-react';
import { useFirebaseSync } from '../context/FirebaseSyncContext';

export function CloudSyncBanner() {
  const { firebaseUser, cloudStatus, cloudError, quotaExceeded } = useFirebaseSync();

  if (quotaExceeded) {
    return (
      <div className="mb-4 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
        <HardDrive className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="font-semibold">Offline/Local Mode Active - Data Saved Safely</span>
        <span className="hidden sm:inline text-amber-700">
          · Cloud backup paused until quota resets.
        </span>
      </div>
    );
  }

  if (!firebaseUser) return null;

  if (cloudStatus === 'error' && cloudError) {
    return (
      <div className="mb-4 flex items-start gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs">
        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="font-semibold">Cloud sync issue</div>
          <p className="text-rose-700 mt-0.5 break-words">{cloudError}</p>
        </div>
      </div>
    );
  }

  return null;
}
