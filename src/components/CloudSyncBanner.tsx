import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useFirebaseSync } from '../context/FirebaseSyncContext';

export function CloudSyncBanner() {
  const { firebaseUser, cloudStatus, cloudError } = useFirebaseSync();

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
