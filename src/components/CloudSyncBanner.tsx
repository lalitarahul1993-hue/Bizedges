import React, { useState } from 'react';
import { AlertCircle, MailCheck, RefreshCw } from 'lucide-react';
import { useFirebaseSync } from '../context/FirebaseSyncContext';

export function CloudSyncBanner() {
  const {
    firebaseUser,
    cloudStatus,
    cloudError,
    resendVerification,
    verifyAndSyncNow,
  } = useFirebaseSync();
  const [busy, setBusy] = useState(false);

  if (!firebaseUser) return null;

  if (cloudStatus === 'needs_verification') {
    return (
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs">
        <div className="flex items-start gap-2.5">
          <MailCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Verify your email to enable cloud sync</div>
            <p className="text-amber-800 mt-0.5">
              We sent a verification link to <strong>{firebaseUser.email}</strong>. Your data is
              saved locally right now and will sync to Firestore automatically once verified.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await resendVerification();
              setBusy(false);
            }}
            className="px-3 py-1.5 font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg disabled:opacity-60"
          >
            Resend Link
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await verifyAndSyncNow();
              setBusy(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            I&apos;ve Verified
          </button>
        </div>
      </div>
    );
  }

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
