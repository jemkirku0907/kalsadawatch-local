import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { InteractiveApp } from './components/InteractiveApp';
import type { WeatherSlot } from './types';

export function App() {
  const [viewMode, setViewMode] = useState<'landing' | 'app'>('landing');
  const [heroWeather, setHeroWeather] = useState<{ slot: WeatherSlot | null; area: string }>({
    slot: null,
    area: 'Metro Manila',
  });

  if (viewMode === 'app') {
    return (
      <div className="min-h-[100dvh] bg-[#F2F2F7] flex items-center justify-center">
        <InteractiveApp onBackToLanding={() => setViewMode('landing')} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#1D1D1F] flex flex-col">
      {/* Apple-style Minimal Sticky Navigation */}
      <header className="sticky top-0 z-[700] bg-white/80 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-[980px] mx-auto px-5 h-12 flex items-center justify-between gap-4">
          <a href="#top" className="text-[15px] font-semibold tracking-tight text-[#1D1D1F]">
            KalsadaWatch
          </a>

          <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-7 text-[12px] text-[#1D1D1F]/80">
            <a href="#preview" className="hover:text-[#1D1D1F] transition">
              Preview
            </a>
            <a href="#capabilities" className="hover:text-[#1D1D1F] transition">
              Features
            </a>
            <a href="#bantay" className="hover:text-[#1D1D1F] transition">
              Bantay
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setViewMode('app')}
            className="px-3.5 py-1.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12px] font-medium cursor-pointer transition"
          >
            Open App
          </button>
        </div>
      </header>

      {/* Editorial Hero */}
      <section id="top" className="max-w-[980px] mx-auto px-5 pt-14 pb-12 sm:pt-20 sm:pb-16 text-center space-y-5">
        <h1 className="text-[40px] sm:text-[56px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#1D1D1F] max-w-2xl mx-auto">
          Road conditions, before you leave.
        </h1>

        <p className="text-[17px] sm:text-[21px] text-[#6E6E73] leading-[1.38] max-w-xl mx-auto font-normal">
          Live street hazards, traffic corridors, and hourly rain-to-road risk forecasts designed for your phone.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => setViewMode('app')}
            className="px-6 py-3 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-[15px] font-medium cursor-pointer transition"
          >
            Launch Mobile App
          </button>
          <a
            href="#preview"
            className="inline-flex items-center gap-0.5 text-[15px] font-medium text-[#0066CC] hover:underline"
          >
            Try interactive preview
            <ChevronRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Interactive iPhone Hardware Showcase */}
      <section id="preview" className="max-w-[980px] mx-auto px-5 pb-20 flex flex-col items-center">
        <div className="w-full max-w-[392px] rounded-[50px] bg-[#1D1D1F] p-[10px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.28)] ring-1 ring-black/15">
          <InteractiveApp
            embeddedPhone
            onExpandFullscreen={() => setViewMode('app')}
            onWeatherChange={(slot, area) => setHeroWeather({ slot, area })}
          />
        </div>
        <p className="mt-5 text-[13px] text-[#86868B] text-center">
          Interactive preview · Tap pins, toggle traffic, or switch tabs below.
        </p>
      </section>

      {/* Clean Apple Product Tiles (Zero AI Slop) */}
      <section id="capabilities" className="bg-[#F5F5F7] py-20">
        <div className="max-w-[980px] mx-auto px-5 space-y-10">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#1D1D1F]">
              Built for everyday Philippine roads.
            </h2>
            <p className="text-[17px] text-[#6E6E73]">
              Everything drivers and motorcycle riders need in one focused mobile interface.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-[28px] bg-white p-8 space-y-3 border border-black/[0.04]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                Weather to Road
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                Slippery and flood risk, hour by hour.
              </h3>
              <p className="text-[15px] text-[#6E6E73] leading-relaxed">
                Scrub from Now to +12 hours to see how rainfall intensity changes slippery (madulas)
                and flood (baha) risk before you start your commute.
              </p>
            </div>

            <div className="rounded-[28px] bg-white p-8 space-y-3 border border-black/[0.04]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                Community Pinning
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                Pin lubak, floods, and bottlenecks in one tap.
              </h3>
              <p className="text-[15px] text-[#6E6E73] leading-relaxed">
                Tap anywhere on the map to drop a hazard pin with automatic street lookup, confirm
                active reports, or clear resolved ones right from your phone.
              </p>
            </div>

            <div className="rounded-[28px] bg-white p-8 space-y-3 border border-black/[0.04]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                Car &amp; Motorcycle
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                Check hazards along your exact route.
              </h3>
              <p className="text-[15px] text-[#6E6E73] leading-relaxed">
                Compare estimated travel time, distance, and active hazard pins near your path before
                heading out.
              </p>
            </div>

            <div className="rounded-[28px] bg-white p-8 space-y-3 border border-black/[0.04]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                Home Screen Ready
              </div>
              <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                Installs like a native phone app.
              </h3>
              <p className="text-[15px] text-[#6E6E73] leading-relaxed">
                Add KalsadaWatch to your iPhone or Android home screen for full-screen navigation,
                night map support, and instant access.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist Bantay Companion Section */}
      <section id="bantay" className="py-20 bg-white">
        <div className="max-w-[980px] mx-auto px-5">
          <div className="rounded-[32px] bg-[#F5F5F7] p-8 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 flex justify-center">
              <img
                src="./mascot.jpg"
                alt="Bantay, the KalsadaWatch companion"
                className="w-44 h-44 sm:w-52 sm:h-52 rounded-[28px] object-cover shadow-md"
              />
            </div>
            <div className="md:col-span-8 space-y-3 text-center md:text-left">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#6E6E73]">
                Meet Bantay
              </div>
              <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">
                Clear advisories, zero clutter.
              </h2>
              <p className="text-[15px] text-[#6E6E73] leading-relaxed">
                Bantay watches live weather in {heroWeather.area} and turns raw rain and wind metrics
                into one clear road safety note.
              </p>
              {heroWeather.slot && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-black/[0.06] text-[13px] text-[#1D1D1F] tabular-num">
                  <span className="font-semibold">{heroWeather.slot.tempC}°C</span>
                  <span className="text-[#86868B]">·</span>
                  <span>{heroWeather.slot.advisory}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Apple-style Minimal Footer */}
      <footer className="border-t border-black/[0.08] bg-[#F5F5F7] py-6 px-5">
        <div className="max-w-[980px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#86868B]">
          <span>KalsadaWatch</span>
          <span>Live road hazards, traffic, and hourly weather forecasts.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
