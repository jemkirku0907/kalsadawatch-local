import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { HazardSeverity, HazardType, LatLng } from '../types';

interface ReportModalProps {
  isOpen: boolean;
  coords: LatLng;
  initialRoadName: string;
  onClose: () => void;
  onSubmit: (data: {
    type: HazardType;
    severity: HazardSeverity;
    roadName: string;
    description: string;
    lat: number;
    lng: number;
  }) => void;
}

export function ReportModal({
  isOpen,
  coords,
  initialRoadName,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const [type, setType] = useState<HazardType>('lubak');
  const [severity, setSeverity] = useState<HazardSeverity>('moderate');
  const [roadName, setRoadName] = useState(initialRoadName);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setRoadName(initialRoadName);
    setError(null);
  }, [initialRoadName]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roadName.trim();
    if (cleaned.length < 2) {
      setError('Enter a road or street name (at least 2 characters).');
      inputRef.current?.focus();
      return;
    }
    onSubmit({
      type,
      severity,
      roadName: cleaned.slice(0, 120),
      description: description.trim().slice(0, 300),
      lat: coords.lat,
      lng: coords.lng,
    });
    setDescription('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-report-title"
      className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/80 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-slate-900 border-t sm:border border-slate-700 p-5 pb-7 sm:pb-5 shadow-2xl space-y-4">
        <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="local-report-title" className="text-base font-bold text-white">
              Pin Road Hazard
            </h2>
            <p className="text-xs text-slate-400 font-mono-num mt-0.5">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['lubak', 'Pothole (Lubak)'],
                ['slippery', 'Slippery (Madulas)'],
                ['flood', 'Flooding (Baha)'],
                ['traffic', 'Heavy Traffic'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setType(val)}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border font-semibold text-left cursor-pointer ${
                  type === val
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSeverity('moderate')}
              className={`min-h-[42px] px-3 py-2 rounded-xl border font-semibold cursor-pointer ${
                severity === 'moderate'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                  : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              Moderate Caution
            </button>
            <button
              type="button"
              onClick={() => setSeverity('severe')}
              className={`min-h-[42px] px-3 py-2 rounded-xl border font-semibold cursor-pointer ${
                severity === 'severe'
                  ? 'bg-red-500/20 border-red-400 text-red-100'
                  : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              Severe Risk
            </button>
          </div>

          <div>
            <label htmlFor="local-road-input" className="block font-semibold text-slate-300 mb-1">
              Road / Street Name
            </label>
            <input
              ref={inputRef}
              id="local-road-input"
              type="text"
              value={roadName}
              onChange={(e) => {
                setRoadName(e.target.value);
                if (error && e.target.value.trim().length >= 2) setError(null);
              }}
              placeholder="e.g. España Blvd near Lacson Ave"
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-950 border text-slate-100 text-sm ${
                error ? 'border-red-400' : 'border-slate-700'
              }`}
            />
            {error && (
              <p role="alert" className="mt-1.5 text-red-300 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="local-desc-input" className="block font-semibold text-slate-300 mb-1">
              Notes for Drivers &amp; Riders (Optional)
            </label>
            <textarea
              id="local-desc-input"
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Deep lubak on outer lane, hidden when raining"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm resize-none"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
            >
              Save Pin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
