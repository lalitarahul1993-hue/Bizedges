import React from 'react';
import { AlertCircle, History, WifiOff } from 'lucide-react';
import { useFirebaseSync } from '../context/FirebaseSyncContext';

export function CloudSyncBanner() {
  const {
    firebaseUser,
    cloudStatus,
    cloudError,
    isOnline,
    hasMoreCloudRecords,
    refreshingCloud,
    loadMoreFromCloud,
  } = useFirebaseSync();

  if (!isOnline) {
    return (
      <div className="mb-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
        <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
        <span className="font-semibold">No internet connection.</span>
        <span className="hidden sm:inline text-amber-700">
          Cloud sync will resume automatically when you are back online.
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
          <div className="font-semibold">Firebase sync error</div>
          <p className="text-rose-700 mt-0.5 break-words">{cloudError}</p>
        </div>
      </div>
    );
  }

  if (hasMoreCloudRecords) {
    return (
      <div className="mb-4 flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <History className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">Showing the latest cloud records to save quota.</span>
        </span>
        <button
          type="button"
          onClick={() => void loadMoreFromCloud()}
          disabled={refreshingCloud}
          className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {refreshingCloud ? 'Loading...' : 'Load older'}
        </button>
      </div>
    );
  }

  return null;
}
