import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { GeoLocationStamp } from '../types';

interface LiveAttendanceCaptureModalProps {
  mode: 'check_in' | 'check_out';
  staffName: string;
  onConfirm: (payload: { photoDataUrl: string; location: GeoLocationStamp }) => void;
  onClose: () => void;
}

const MAX_PHOTO_WIDTH = 360;
const MAX_PHOTO_DATAURL_CHARS = 55000;

function drawStampedCompactJpeg(
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  canvas: HTMLCanvasElement,
  staffName: string
): string {
  const safeW = Math.max(1, srcW);
  const safeH = Math.max(1, srcH);
  const scale = Math.min(1, MAX_PHOTO_WIDTH / safeW);
  const targetW = Math.max(160, Math.round(safeW * scale));
  const targetH = Math.max(120, Math.round(safeH * scale));

  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(source, 0, 0, targetW, targetH);

  // Subtle timestamp watermark bar on captured attendance photo
  const stampText = `${staffName} · ${new Date().toLocaleString('en-IN')}`;
  const barH = Math.max(24, Math.round(targetH * 0.1));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, targetH - barH, targetW, barH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.max(10, Math.round(barH * 0.42))}px sans-serif`;
  ctx.fillText(stampText, 8, targetH - Math.round(barH * 0.3), targetW - 16);

  let dataUrl = canvas.toDataURL('image/jpeg', 0.62);
  if (dataUrl.length > MAX_PHOTO_DATAURL_CHARS) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.46);
  }
  if (dataUrl.length > MAX_PHOTO_DATAURL_CHARS) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.32);
  }
  return dataUrl;
}

export function LiveAttendanceCaptureModal({
  mode,
  staffName,
  onConfirm,
  onClose,
}: LiveAttendanceCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(true);

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'ready' | 'error'>('starting');
  const [cameraError, setCameraError] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  const [locStatus, setLocStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [locError, setLocError] = useState('');
  const [location, setLocation] = useState<GeoLocationStamp | null>(null);
  const [allowPhotoOnly, setAllowPhotoOnly] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    stopStream();
    if (!mountedRef.current) return;
    setCameraStatus('starting');
    setCameraError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Live camera is not supported in this browser. Use device camera button below.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraStatus('ready');
    } catch (err) {
      if (!mountedRef.current) return;
      setCameraStatus('error');
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera access was blocked. Allow camera permission or use device camera upload below.'
      );
    }
  };

  const applyPosition = async (pos: GeolocationPosition) => {
    const lat = Math.round(pos.coords.latitude * 1000000) / 1000000;
    const lng = Math.round(pos.coords.longitude * 1000000) / 1000000;
    const accuracy = Math.round(pos.coords.accuracy || 0);
    let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    try {
      const controller = new AbortController();
      const t = window.setTimeout(() => controller.abort(), 4500);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { Accept: 'application/json' }, signal: controller.signal }
      );
      window.clearTimeout(t);
      if (res.ok) {
        const data = (await res.json()) as { display_name?: string };
        if (data.display_name) {
          address = data.display_name.split(',').slice(0, 4).join(', ');
        }
      }
    } catch {
      // Keep exact GPS lat/lng fallback cleanly
    }

    if (!mountedRef.current) return;
    setLocation({
      lat,
      lng,
      accuracy,
      address,
      capturedAt: new Date().toISOString(),
    });
    setLocStatus('ready');
    setAllowPhotoOnly(false);
  };

  const fetchLiveLocation = () => {
    setLocStatus('loading');
    setLocError('');
    if (!navigator.geolocation) {
      setLocStatus('error');
      setLocError('GPS geolocation is not supported by this browser. You can still confirm with photo.');
      return;
    }

    // Try high accuracy first (8s), then fall back cleanly to fast network/coarse GPS (6s)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void applyPosition(pos);
      },
      (firstErr) => {
        if (firstErr.code === 1) {
          if (!mountedRef.current) return;
          setLocStatus('error');
          setLocError(
            'Location permission denied. Enable GPS in browser settings or continue with photo verification below.'
          );
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            void applyPosition(pos);
          },
          () => {
            if (!mountedRef.current) return;
            setLocStatus('error');
            setLocError(
              'Could not lock GPS signal right now. Retry GPS or continue with photo verification below.'
            );
          },
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
  };

  useEffect(() => {
    mountedRef.current = true;
    void startCamera();
    fetchLiveLocation();
    return () => {
      mountedRef.current = false;
      stopStream();
    };
  }, []);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError('Camera is warming up. Please wait 1 second and tap Capture again.');
      return;
    }

    const dataUrl = drawStampedCompactJpeg(
      video,
      video.videoWidth,
      video.videoHeight,
      canvas,
      staffName
    );
    if (!dataUrl) {
      setCameraError('Could not capture photo frame. Please retry or use device camera.');
      return;
    }
    setCameraError('');
    setPhotoDataUrl(dataUrl);
    stopStream();
  };

  const handleRetake = () => {
    setPhotoDataUrl(null);
    setCameraError('');
    void startCamera();
  };

  const handleFallbackCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (canvas) {
          const compact = drawStampedCompactJpeg(img, img.width, img.height, canvas, staffName);
          setPhotoDataUrl(compact || rawDataUrl);
        } else {
          setPhotoDataUrl(rawDataUrl);
        }
        setCameraError('');
        stopStream();
      };
      img.onerror = () => {
        setCameraError('Could not read the selected photo. Please try capturing again.');
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      setCameraError('Could not open camera image. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const canConfirm = Boolean(photoDataUrl && (location || allowPhotoOnly));

  const handleConfirm = () => {
    if (!photoDataUrl || isConfirming) return;
    const finalLocation: GeoLocationStamp =
      location || {
        lat: 0,
        lng: 0,
        address: 'GPS unavailable (Photo verified)',
        capturedAt: new Date().toISOString(),
      };
    if (!location && !allowPhotoOnly) return;

    setIsConfirming(true);
    stopStream();
    onConfirm({ photoDataUrl, location: finalLocation });
  };

  const isCheckIn = mode === 'check_in';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isCheckIn ? 'Live Check-In Verification' : 'Live Check-Out Verification'}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="min-w-0 pr-2">
            <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
              {isCheckIn ? 'Live Check-In Verification' : 'Live Check-Out Verification'}
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Capture a live selfie to verify your {isCheckIn ? 'check-in' : 'check-out'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Step 1: Live Photo Capture */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-indigo-700" />
                1. Live Attendance Photo
              </span>
              {photoDataUrl && (
                <span className="text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Photo Ready
                </span>
              )}
            </div>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[4/3] flex items-center justify-center">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Captured live attendance"
                  className="w-full h-full object-cover"
                />
              ) : cameraStatus === 'error' ? (
                <div className="p-5 text-center text-white space-y-3">
                  <AlertTriangle className="w-7 h-7 text-amber-400 mx-auto" />
                  <p className="text-xs text-slate-200 max-w-xs mx-auto">{cameraError}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white text-slate-900 rounded-lg"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Camera
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Device Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        onChange={handleFallbackCameraFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {cameraStatus === 'starting' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/70 text-xs text-white">
                      Starting live camera...
                    </div>
                  )}
                </>
              )}
            </div>

            {cameraError && cameraStatus !== 'error' && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                {cameraError}
              </p>
            )}

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex flex-wrap items-center gap-2">
              {photoDataUrl ? (
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake Photo
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={cameraStatus !== 'ready'}
                    onClick={handleCapturePhoto}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 rounded-lg transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    Capture Live Photo
                  </button>
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Camera Upload
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handleFallbackCameraFile}
                      className="hidden"
                    />
                  </label>
                </>
              )}
            </div>
          </div>

          {/* Step 2: Live GPS Location */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <MapPin className="w-4 h-4 text-emerald-700" />
                2. Live GPS Location
              </span>
              <button
                type="button"
                onClick={fetchLiveLocation}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh GPS
              </button>
            </div>

            {locStatus === 'loading' && (
              <p className="text-xs text-slate-500">Capturing live GPS coordinates...</p>
            )}

            {locStatus === 'ready' && location && (
              <div className="text-xs space-y-1">
                <div className="font-medium text-slate-900">{location.address}</div>
                <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                  Lat {location.lat.toFixed(5)}, Lng {location.lng.toFixed(5)}
                  {location.accuracy ? ` · ±${location.accuracy}m` : ''}
                </div>
              </div>
            )}

            {locStatus === 'error' && (
              <div className="space-y-2">
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                  {locError}
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowPhotoOnly}
                    onChange={(e) => setAllowPhotoOnly(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-700"
                  />
                  Continue with Live Photo only (mark GPS unavailable)
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Confirm Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-white flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="px-4 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm || isConfirming}
            onClick={handleConfirm}
            className={`px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed ${
              isCheckIn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-700 hover:bg-indigo-800'
            }`}
          >
            {isConfirming
              ? 'Saving...'
              : isCheckIn
                ? 'Confirm Live Check-In'
                : 'Confirm Live Check-Out'}
          </button>
        </div>
      </div>
    </div>
  );
}
