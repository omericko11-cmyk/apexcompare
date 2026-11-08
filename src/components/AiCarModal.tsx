import React, { useState } from 'react';
import { Car, UnitSystem } from '../types';
import { 
  Sparkles, 
  X, 
  Zap, 
  Check, 
  ArrowRight, 
  Timer, 
  Wind, 
  Flame, 
  DollarSign, 
  Gauge, 
  Car as CarIcon,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { formatPrice, formatDownforce } from '../utils/calculations';

interface AiCarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCar: (car: Car, slotIndex?: number | null) => void;
  unitSystem?: UnitSystem;
  defaultSlotIndex?: number | null;
  slotsCount?: number;
}

const POPULAR_AI_SUGGESTIONS = [
  '2025 Chevrolet Corvette ZR1',
  '2024 Aston Martin Valkyrie',
  '2024 Porsche 911 Dakar',
  '2025 BMW M5 Touring',
  '2024 Ferrari SF90 XX Stradale',
  '2025 McLaren W1',
  '2026 Bugatti Tourbillon',
  '2024 Lamborghini Huracán Sterrato',
  '2024 Tesla Cybertruck Cyberbeast',
  '1997 Toyota Supra Twin Turbo Mk4'
];

export const AiCarModal: React.FC<AiCarModalProps> = ({
  isOpen,
  onClose,
  onAddCar,
  unitSystem = 'metric',
  defaultSlotIndex = null,
  slotsCount = 3
}) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [generatedCar, setGeneratedCar] = useState<Car | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(defaultSlotIndex);

  if (!isOpen) return null;

  const handleGenerate = async (queryToRun?: string) => {
    const q = (queryToRun || prompt).trim();
    if (!q) return;

    setIsLoading(true);
    setError(null);
    setGeneratedCar(null);
    setLoadingStep(1);

    const stepInterval = setInterval(() => {
      setLoadingStep(prev => (prev < 3 ? prev + 1 : prev));
    }, 900);

    try {
      const res = await fetch('/api/ai/generate-car', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });

      clearInterval(stepInterval);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to generate vehicle specs');
      }

      const data = await res.json();
      if (data.car) {
        setGeneratedCar(data.car);
      } else {
        throw new Error('AI returned an empty vehicle specification');
      }
    } catch (err: any) {
      setError(err?.message || 'Error communicating with AI service. Please try again.');
    } finally {
      clearInterval(stepInterval);
      setIsLoading(false);
    }
  };

  const handleAcceptAndAdd = (slotToUse?: number | null) => {
    if (!generatedCar) return;
    const finalSlot = slotToUse !== undefined ? slotToUse : selectedSlot;
    onAddCar(generatedCar, finalSlot);
    handleResetAndClose();
  };

  const handleResetAndClose = () => {
    setPrompt('');
    setGeneratedCar(null);
    setError(null);
    setIsLoading(false);
    onClose();
  };

  const isMetric = unitSystem === 'metric';
  const currentUnit: UnitSystem = isMetric ? 'metric' : 'imperial';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="ai-car-generator-modal"
        className="bg-white dark:bg-zinc-900 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-red-500/30 overflow-hidden text-zinc-900 dark:text-zinc-100 transition-colors"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-linear-to-r from-red-600 via-red-600 to-zinc-900 text-white flex items-center justify-between relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-zinc-950 flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3 h-3 fill-zinc-950" />
                Gemini 3.8 Flash
              </span>
              <span className="text-[11px] font-bold text-red-100 uppercase tracking-widest font-mono">
                AI Spec Synthesizer
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-1 text-white font-condensed uppercase flex items-center gap-2">
              <span>Type Any Car & AI Adds It</span>
            </h2>
            <p className="text-xs text-red-100/90 mt-0.5">
              Enter any make, model, concept, or hypercar. AI calculates dyno physics, lap times, downforce, and fetches real photos.
            </p>
          </div>

          <button
            id="close-ai-car-modal-btn"
            onClick={handleResetAndClose}
            className="p-2 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Input Form */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
              <CarIcon className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span>What vehicle would you like to add?</span>
            </label>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="ai-car-prompt-input"
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleGenerate()}
                  disabled={isLoading}
                  placeholder="e.g. 2025 Corvette ZR1, Aston Martin Valkyrie, Porsche 911 Dakar..."
                  className="w-full px-4 py-3 text-sm bg-zinc-50 dark:bg-zinc-800/90 border border-zinc-300 dark:border-zinc-700 rounded-xl dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-red-500 focus:border-red-500 font-medium transition-all shadow-inner"
                  autoFocus
                />
              </div>

              <button
                id="ai-car-generate-submit-btn"
                onClick={() => handleGenerate()}
                disabled={isLoading || !prompt.trim()}
                className="px-5 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-red-600/20 flex items-center gap-2 cursor-pointer shrink-0"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Synthesizing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300 fill-amber-300" />
                    <span>Generate Car</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Prompt Suggestions */}
          {!generatedCar && !isLoading && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <span>Or pick an enthusiast benchmark:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_AI_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setPrompt(item);
                      handleGenerate(item);
                    }}
                    className="px-2.5 py-1 text-xs rounded-lg bg-zinc-100 hover:bg-red-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-700 dark:hover:text-red-400 border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer text-left"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Loading Animation States */}
          {isLoading && (
            <div className="p-6 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200 dark:border-zinc-700 text-center space-y-3 animate-in fade-in">
              <div className="w-12 h-12 mx-auto rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
                <Sparkles className="w-6 h-6 animate-pulse text-amber-500" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
                  {loadingStep === 1 && "Querying Gemini 3.8 Flash Engine..."}
                  {loadingStep === 2 && "Synthesizing Horsepower, Torque & Aerodynamic Downforce..."}
                  {loadingStep >= 3 && "Resolving Authentic Photography via CarImagery Gateway..."}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Building complete physics and Nürburgring lap time data for <span className="font-semibold text-red-600 dark:text-red-400 font-mono">"{prompt}"</span>
                </p>
              </div>

              {/* Progress bar */}
              <div className="w-full max-w-xs mx-auto h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-linear-to-r from-red-600 to-amber-400 transition-all duration-500 rounded-full"
                  style={{ width: `${(loadingStep / 3) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Generated Vehicle Result Preview */}
          {generatedCar && (
            <div className="bg-white dark:bg-zinc-800/90 rounded-2xl border-2 border-red-500/40 overflow-hidden shadow-lg animate-in fade-in duration-300">
              {/* Photo & Badge Banner */}
              <div className="relative aspect-[16/9] sm:h-52 w-full bg-zinc-950 overflow-hidden">
                <img 
                  src={generatedCar.imageUrl} 
                  alt={`${generatedCar.make} ${generatedCar.model}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-red-600 text-white shadow-xs">
                    AI Synthesized
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-950/80 text-emerald-400 backdrop-blur-xs border border-white/20">
                    ⚡ {generatedCar.carImagerySource || 'CarImagery API Synced'}
                  </span>
                </div>

                {generatedCar.badge && (
                  <div className="absolute top-3 right-3 bg-amber-500 text-zinc-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-md shadow-xs">
                    {generatedCar.badge}
                  </div>
                )}

                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="text-xs uppercase font-mono text-zinc-300 block">{generatedCar.year} {generatedCar.make}</span>
                  <h3 className="text-xl font-black uppercase font-condensed tracking-tight text-white flex items-center justify-between">
                    <span>{generatedCar.model}</span>
                    <span className="text-red-400 font-mono text-base font-bold">{formatPrice(generatedCar.price)}</span>
                  </h3>
                  <span className="text-[11px] text-zinc-300 font-medium block">{generatedCar.trim}</span>
                </div>
              </div>

              {/* Spec Grid */}
              <div className="p-4 space-y-3 bg-zinc-50 dark:bg-zinc-800/40">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {/* Horsepower */}
                  <div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block flex items-center gap-1">
                      <Flame className="w-3 h-3 text-red-500" />
                      Horsepower
                    </span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">
                      {generatedCar.hp} HP
                    </span>
                  </div>

                  {/* 0-60 Time */}
                  <div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block flex items-center gap-1">
                      <Gauge className="w-3 h-3 text-amber-500" />
                      0-60 mph
                    </span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">
                      {generatedCar.acceleration060}s
                    </span>
                  </div>

                  {/* Lap Time */}
                  <div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block flex items-center gap-1">
                      <Timer className="w-3 h-3 text-blue-500" />
                      Lap Time
                    </span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">
                      {generatedCar.lapTime}
                    </span>
                  </div>

                  {/* Aerodynamic Downforce */}
                  <div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block flex items-center gap-1">
                      <Wind className="w-3 h-3 text-cyan-500" />
                      Downforce
                    </span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">
                      {formatDownforce(generatedCar.downforce, currentUnit, generatedCar.downforceSpeedMph).value} {formatDownforce(generatedCar.downforce, currentUnit, generatedCar.downforceSpeedMph).label}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed bg-white dark:bg-zinc-800 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <div className="font-bold text-zinc-900 dark:text-white mb-0.5 font-mono text-[11px]">
                    {generatedCar.engine} • {generatedCar.drivetrain} • {generatedCar.transmission}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 italic">
                    "{generatedCar.description}"
                  </p>
                </div>

                {/* Target Comparison Slot Selector */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-zinc-200 dark:border-zinc-700">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Assign to Slot:</span>
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map((slotIdx) => (
                        <button
                          key={slotIdx}
                          type="button"
                          onClick={() => setSelectedSlot(slotIdx)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                            selectedSlot === slotIdx
                              ? 'bg-red-600 text-white border-red-600 shadow-xs'
                              : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-red-400'
                          }`}
                        >
                          Slot {slotIdx + 1}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setSelectedSlot(null)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer ${
                          selectedSlot === null
                            ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                            : 'bg-white dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700'
                        }`}
                      >
                        Fleet Only
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGeneratedCar(null)}
                      className="px-3 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
                    >
                      Try Another
                    </button>

                    <button
                      id="ai-car-accept-btn"
                      type="button"
                      onClick={() => handleAcceptAndAdd()}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>{selectedSlot !== null ? `Add & Compare in Slot ${selectedSlot + 1}` : 'Add to Fleet'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
