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

export function LiveAttendanceCaptureModal({
  mode,
  staffName,
  onConfirm,
  onClose,
}: LiveAttendanceCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'ready' | 'error'>('starting');
  const [cameraError, setCameraError] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  const [locStatus, setLocStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [locError, setLocError] = useState('');
  const [location, setLocation] = useState<GeoLocationStamp | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    stopStream();
    setCameraStatus('starting');
    setCameraError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Live camera is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraStatus('ready');
    } catch (err) {
      setCameraStatus('error');
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera access was blocked. Allow camera permission or use mobile camera upload below.'
      );
    }
  };

  const fetchLiveLocation = () => {
    setLocStatus('loading');
    setLocError('');
    if (!navigator.geolocation) {
      setLocStatus('error');
      setLocError('GPS geolocation is not supported by this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Math.round(pos.coords.latitude * 1000000) / 1000000;
        const lng = Math.round(pos.coords.longitude * 1000000) / 1000000;
        const accuracy = Math.round(pos.coords.accuracy || 0);
        let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
            { headers: { Accept: 'application/json' } }
          );
          if (res.ok) {
            const data = (await res.json()) as { display_name?: string };
            if (data.display_name) {
              address = data.display_name.split(',').slice(0, 4).join(', ');
            }
          }
        } catch {
          // Keep exact GPS lat/lng fallback cleanly
        }

        setLocation({
          lat,
          lng,
          accuracy,
          address,
          capturedAt: new Date().toISOString(),
        });
        setLocStatus('ready');
      },
      (err) => {
        setLocStatus('error');
        setLocError(
          err.code === 1
            ? 'Location permission denied. Please enable GPS/Location access in your browser.'
            : 'Could not lock GPS signal. Please retry location capture.'
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    startCamera();
    fetchLiveLocation();
    return () => {
      stopStream();
    };
  }, []);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);

    // Subtle timestamp watermark bar on captured attendance photo
    const stampText = `${staffName} · ${new Date().toLocaleString('en-IN')}`;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, height - 34, width, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(stampText, 12, height - 12);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
    setPhotoDataUrl(dataUrl);
    stopStream();
  };

  const handleRetake = () => {
    setPhotoDataUrl(null);
    startCamera();
  };

  const handleFallbackCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        stopStream();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    if (!photoDataUrl || !location) return;
    stopStream();
    onConfirm({ photoDataUrl, location });
  };

  const isCheckIn = mode === 'check_in';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isCheckIn ? 'Live Check-In Verification' : 'Live Check-Out Verification'}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              {isCheckIn ? 'Live Check-In Verification' : 'Live Check-Out Verification'}
            </h3>
            <p className="text-xs text-slate-500">
              Live selfie photo and live GPS location are required to mark attendance
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>

        <div className="p-5 space-y-5">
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
                  Photo Captured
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
                      onClick={startCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 rounded-lg"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Camera
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Capture via Device Camera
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

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex items-center justify-between gap-2">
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
                <button
                  type="button"
                  disabled={cameraStatus !== 'ready'}
                  onClick={handleCapturePhoto}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 rounded-lg transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Capture Live Photo
                </button>
              )}
            </div>
          </div>

          {/* Step 2: Live GPS Location */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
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
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                {locError}
              </div>
            )}
          </div>

          {/* Final Confirm Action */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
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
              disabled={!photoDataUrl || !location}
              onClick={handleConfirm}
              className={`px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed ${
                isCheckIn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-700 hover:bg-indigo-800'
              }`}
            >
              {isCheckIn ? 'Confirm Live Check-In' : 'Confirm Live Check-Out'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
