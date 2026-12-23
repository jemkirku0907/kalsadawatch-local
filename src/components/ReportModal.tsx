import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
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
      setError('Enter a road or street name.');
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
      aria-labelledby="ios-report-title"
      className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center sm:p-4 bg-black/35 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-[#F2F2F7] p-5 pb-7 sm:pb-5 shadow-2xl space-y-4 text-[#1D1D1F]">
        <div className="w-9 h-1 rounded-full bg-black/15 mx-auto sm:hidden" />

        <div className="flex items-center justify-between">
          <div>
            <h2 id="ios-report-title" className="text-[17px] font-semibold tracking-tight">
              Report Hazard
            </h2>
            <p className="text-[12px] text-[#6E6E73] tabular-num">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center text-[#6E6E73] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 text-[13px]">
          {/* Hazard Type */}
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
                className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl text-left font-medium transition cursor-pointer ${
                  type === val
                    ? 'bg-[#007AFF] text-white shadow-sm'
                    : 'bg-white text-[#1D1D1F] border border-black/[0.06]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* iOS Segmented Severity */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-black/[0.06]">
            <button
              type="button"
              onClick={() => setSeverity('moderate')}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                severity === 'moderate' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73]'
              }`}
            >
              Moderate
            </button>
            <button
              type="button"
              onClick={() => setSeverity('severe')}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                severity === 'severe' ? 'bg-white text-[#FF3B30] shadow-xs' : 'text-[#6E6E73]'
              }`}
            >
              Severe
            </button>
          </div>

          {/* Grouped Inputs */}
          <div className="rounded-2xl bg-white border border-black/[0.06] overflow-hidden divide-y divide-black/[0.06]">
            <div className="px-3.5 py-2.5">
              <label htmlFor="ios-road-input" className="block text-[11px] font-medium text-[#86868B] mb-0.5">
                Road or Street
              </label>
              <input
                ref={inputRef}
                id="ios-road-input"
                type="text"
                value={roadName}
                onChange={(e) => {
                  setRoadName(e.target.value);
                  if (error && e.target.value.trim().length >= 2) setError(null);
                }}
                placeholder="e.g. España Blvd near Lacson Ave"
                className="w-full text-[15px] text-[#1D1D1F] placeholder:text-[#AEAEB2] bg-transparent focus:outline-none"
              />
            </div>
            <div className="px-3.5 py-2.5">
              <label htmlFor="ios-desc-input" className="block text-[11px] font-medium text-[#86868B] mb-0.5">
                Notes (Optional)
              </label>
              <textarea
                id="ios-desc-input"
                rows={2}
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deep lubak on outer lane..."
                className="w-full text-[15px] text-[#1D1D1F] placeholder:text-[#AEAEB2] bg-transparent resize-none focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#FF3B30] px-1">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold cursor-pointer transition"
          >
            Add Pin to Map
          </button>
        </form>
      </div>
    </div>
  );
}
