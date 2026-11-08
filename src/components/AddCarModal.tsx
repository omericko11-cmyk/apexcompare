import React, { useState } from 'react';
import { Car, UnitSystem } from '../types';
import { X, Check, Zap, Globe, Sparkles, RefreshCw } from 'lucide-react';

interface AddCarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCar: (car: Car) => void;
  unitSystem?: UnitSystem;
}

export const AddCarModal: React.FC<AddCarModalProps> = ({
  isOpen,
  onClose,
  onAddCar,
  unitSystem = 'metric'
}) => {
  const isMetric = unitSystem === 'metric';

  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: 2024,
    trim: 'Custom Spec',
    category: 'Sports Car' as Car['category'],
    price: 65000,
    hp: 450,
    torque: isMetric ? 542 : 400, // Nm or lb-ft input
    maxSpeed: isMetric ? 282 : 175, // km/h or mph input
    weight: isMetric ? 1520 : 3350, // kg or lbs input
    acceleration060: 3.5,
    quarterMile: 11.5,
    downforce: isMetric ? 158 : 350, // kg or lbs
    downforceSpeedMph: 125,
    lapTime: '7:35.00',
    lapTimeSeconds: 455.0,
    engine: '3.0L Turbo Inline-6 Tuned',
    drivetrain: 'RWD' as Car['drivetrain'],
    transmission: '6-Speed Manual',
    fuelEconomy: '18 / 26 MPG',
    brakingDistance600: isMetric ? 31.1 : 102, // meters or feet
    cargoCapacity: 12.0,
    warranty: 'Tuner Custom / Modified',
    imageUrl: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1000&q=80',
    description: 'Custom build modified for street and track performance.'
  });

  const [isFetchingApiImage, setIsFetchingApiImage] = useState(false);
  const [apiSyncedNotice, setApiSyncedNotice] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiFilling, setIsAiFilling] = useState(false);

  const handleAiAutoFill = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiFilling(true);
    setApiSyncedNotice('Generating realistic engineering specs with Gemini 3.8 Flash...');
    try {
      const res = await fetch('/api/ai/generate-car', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: aiPrompt.trim() })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.car) {
          const c = data.car;
          setFormData({
            make: c.make || '',
            model: c.model || '',
            year: c.year || 2024,
            trim: c.trim || 'Performance Spec',
            category: c.category || 'Sports Car',
            price: c.price || 85000,
            hp: c.hp || 500,
            torque: isMetric ? Math.round((c.torque || 450) * 1.35582) : (c.torque || 450),
            maxSpeed: isMetric ? Math.round((c.maxSpeed || 180) * 1.60934) : (c.maxSpeed || 180),
            weight: isMetric ? Math.round((c.weight || 3400) * 0.453592) : (c.weight || 3400),
            acceleration060: c.acceleration060 || 3.4,
            quarterMile: c.quarterMile || 11.2,
            downforce: isMetric ? Math.round((c.downforce || 350) * 0.453592) : (c.downforce || 350),
            downforceSpeedMph: c.downforceSpeedMph || 155,
            lapTime: c.lapTime || '7:25.00',
            lapTimeSeconds: c.lapTimeSeconds || 445.0,
            engine: c.engine || 'High Performance Engine',
            drivetrain: c.drivetrain || 'RWD',
            transmission: c.transmission || 'Automatic',
            fuelEconomy: c.fuelEconomy || '18 / 24 MPG',
            brakingDistance600: isMetric ? Math.round((c.brakingDistance600 || 98) * 0.3048) : (c.brakingDistance600 || 98),
            cargoCapacity: c.cargoCapacity || 10.0,
            warranty: c.warranty || '3 Years / 36,000 Miles',
            imageUrl: c.imageUrl || formData.imageUrl,
            description: c.description || ''
          });
          setApiSyncedNotice(`⚡ AI Specs and Photo Auto-Filled for ${c.year} ${c.make} ${c.model}!`);
          setTimeout(() => setApiSyncedNotice(null), 4000);
        }
      }
    } catch (err) {
      console.error('AI Auto-Fill error', err);
      setApiSyncedNotice('Failed to auto-fill with AI.');
      setTimeout(() => setApiSyncedNotice(null), 3000);
    } finally {
      setIsAiFilling(false);
    }
  };

  if (!isOpen) return null;

  const fetchCarImageryPhoto = async (makeToQuery?: string, modelToQuery?: string, yearToQuery?: number) => {
    const qMake = (makeToQuery ?? formData.make).trim();
    const qModel = (modelToQuery ?? formData.model).trim();
    const qYear = yearToQuery ?? formData.year;
    if (!qMake && !qModel) return;

    setIsFetchingApiImage(true);
    try {
      const query = new URLSearchParams({
        make: qMake,
        model: qModel,
        year: String(qYear)
      });
      const res = await fetch(`/api/car-imagery?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          setFormData(prev => ({ ...prev, imageUrl: data.imageUrl }));
          setApiSyncedNotice(data.source || 'CarImagery API Synced');
          setTimeout(() => setApiSyncedNotice(null), 3500);
        }
      }
    } catch (err) {
      console.error('Failed to fetch car image via CarImagery API', err);
    } finally {
      setIsFetchingApiImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.make || !formData.model) return;

    // If user left the default placeholder image, try auto-fetching via CarImagery first
    let finalImageUrl = formData.imageUrl;
    let finalSource = 'CarImagery API Gateway';

    if (formData.imageUrl.includes('photo-1544829099-b9a0c07fad1a')) {
      try {
        const query = new URLSearchParams({
          make: formData.make,
          model: formData.model,
          year: String(formData.year)
        });
        const res = await fetch(`/api/car-imagery?${query.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.imageUrl) {
            finalImageUrl = data.imageUrl;
            finalSource = data.source || 'CarImagery API';
          }
        }
      } catch (err) {
        // fallback
      }
    }

    // Convert display values back to standard internal canonical metrics if entered in metric
    const canonicalTorque = isMetric ? Math.round(formData.torque / 1.35582) : formData.torque;
    const canonicalSpeed = isMetric ? Math.round(formData.maxSpeed / 1.60934) : formData.maxSpeed;
    const canonicalWeight = isMetric ? Math.round(formData.weight / 0.453592) : formData.weight;
    const canonicalDownforce = isMetric ? Math.round(formData.downforce / 0.453592) : formData.downforce;
    const canonicalBraking = isMetric ? Math.round(formData.brakingDistance600 / 0.3048) : formData.brakingDistance600;

    const newCar: Car = {
      ...formData,
      id: `custom-car-${Date.now()}`,
      badge: 'Custom Build',
      torque: canonicalTorque,
      maxSpeed: canonicalSpeed,
      weight: canonicalWeight,
      downforce: canonicalDownforce,
      brakingDistance600: canonicalBraking,
      imageUrl: finalImageUrl,
      isCarImagerySynced: true,
      carImagerySource: finalSource,
      carImageryTimestamp: new Date().toLocaleTimeString()
    };

    onAddCar(newCar);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="add-custom-car-modal"
        className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-red-100 dark:border-zinc-800 overflow-hidden text-zinc-900 dark:text-zinc-100"
      >
        <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 bg-linear-to-r from-red-600 via-red-600 to-red-700 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white">
                Tuning Garage
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/10 text-white flex items-center gap-1 border border-white/20">
                <Globe className="w-3 h-3 text-emerald-300" />
                <span>CarImagery Connected</span>
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight mt-1 text-white font-condensed uppercase">
              Add Custom or Tuned Vehicle
            </h2>
          </div>
          <button
            id="close-add-car-modal"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[70vh] space-y-4">
          {/* AI Auto-Fill Assistant */}
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-700/40 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Sparkles className="w-4 h-4 fill-amber-400 text-amber-500 animate-pulse" />
                <span>AI Auto-Fill with Gemini 3.8 Flash</span>
              </div>
              <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded font-bold">
                Instant Specs & Photo
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id="ai-quick-fill-input"
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAiAutoFill();
                  }
                }}
                disabled={isAiFilling}
                placeholder="Type any car name (e.g. 2024 Corvette ZR1, Aston Martin Valkyrie)..."
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-amber-300 dark:border-amber-700/50 rounded-lg text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                id="ai-quick-fill-btn"
                onClick={handleAiAutoFill}
                disabled={isAiFilling || !aiPrompt.trim()}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-zinc-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
              >
                {isAiFilling ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Auto-filling...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 fill-zinc-950" />
                    <span>Auto-Fill</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Make *</label>
              <input
                id="input-car-make"
                required
                type="text"
                placeholder="e.g. Nissan"
                value={formData.make}
                onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                onBlur={() => {
                  if (formData.make && formData.model) fetchCarImageryPhoto();
                }}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Model *</label>
              <input
                id="input-car-model"
                required
                type="text"
                placeholder="e.g. Silvia S15 Spec-R"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                onBlur={() => {
                  if (formData.make && formData.model) fetchCarImageryPhoto();
                }}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Year</label>
              <input
                id="input-car-year"
                type="number"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Trim / Spec</label>
              <input
                id="input-car-trim"
                type="text"
                value={formData.trim}
                onChange={(e) => setFormData({ ...formData, trim: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Category</label>
              <select
                id="input-car-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as Car['category'] })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              >
                <option value="Supercar">Supercar</option>
                <option value="Sports Car">Sports Car</option>
                <option value="Track Special">Track Special</option>
                <option value="Muscle">Muscle</option>
                <option value="Hot Hatch">Hot Hatch</option>
                <option value="Electric/EV">Electric/EV</option>
                <option value="Performance Sedan">Performance Sedan</option>
              </select>
            </div>
          </div>

          <div className="p-4 bg-red-50/50 dark:bg-zinc-800/50 rounded-xl border border-red-100 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                Performance & Benchmark Metrics
              </h4>
              <span className="text-[10px] uppercase font-bold text-zinc-500 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                Units: {isMetric ? 'Metric (km/h, kg, Nm)' : 'Imperial (mph, lbs, lb-ft)'}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Price ($ USD)</label>
                <input
                  id="input-car-price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Power ({isMetric ? 'PS / HP' : 'HP'})</label>
                <input
                  id="input-car-hp"
                  type="number"
                  value={formData.hp}
                  onChange={(e) => setFormData({ ...formData, hp: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Torque ({isMetric ? 'Nm' : 'lb-ft'})</label>
                <input
                  id="input-car-torque"
                  type="number"
                  value={formData.torque}
                  onChange={(e) => setFormData({ ...formData, torque: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Curb Weight ({isMetric ? 'kg' : 'lbs'})</label>
                <input
                  id="input-car-weight"
                  type="number"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Top Speed ({isMetric ? 'km/h' : 'mph'})</label>
                <input
                  id="input-car-speed"
                  type="number"
                  value={formData.maxSpeed}
                  onChange={(e) => setFormData({ ...formData, maxSpeed: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">0-100 km/h / 0-60 (s)</label>
                <input
                  id="input-car-060"
                  type="number"
                  step="0.1"
                  value={formData.acceleration060}
                  onChange={(e) => setFormData({ ...formData, acceleration060: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Lap Time (e.g. 7:35.00)</label>
                <input
                  id="input-car-laptime"
                  type="text"
                  placeholder="e.g. 7:25.40"
                  value={formData.lapTime}
                  onChange={(e) => {
                    const val = e.target.value;
                    let sec = 455;
                    const parts = val.split(':');
                    if (parts.length === 2) {
                      sec = (parseFloat(parts[0]) || 0) * 60 + (parseFloat(parts[1]) || 0);
                    }
                    setFormData({ ...formData, lapTime: val, lapTimeSeconds: sec });
                  }}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Downforce ({isMetric ? 'kg' : 'lbs'})</label>
                <input
                  id="input-car-downforce"
                  type="number"
                  value={formData.downforce}
                  onChange={(e) => setFormData({ ...formData, downforce: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Engine / Powertrain</label>
              <input
                id="input-car-engine"
                type="text"
                value={formData.engine}
                onChange={(e) => setFormData({ ...formData, engine: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Drivetrain</label>
              <select
                id="input-car-drivetrain"
                value={formData.drivetrain}
                onChange={(e) => setFormData({ ...formData, drivetrain: e.target.value as Car['drivetrain'] })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500"
              >
                <option value="RWD">RWD (Rear-Wheel Drive)</option>
                <option value="AWD">AWD (All-Wheel Drive)</option>
                <option value="FWD">FWD (Front-Wheel Drive)</option>
              </select>
            </div>
          </div>

          {/* CarImagery API Synchronization Box */}
          <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-red-600" />
                <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase">
                  CarImagery API Photo Sync
                </label>
              </div>
              <button
                type="button"
                id="fetch-car-image-api-btn"
                disabled={isFetchingApiImage}
                onClick={() => fetchCarImageryPhoto()}
                className="text-[11px] font-bold text-red-600 hover:text-red-700 dark:text-red-400 flex items-center gap-1 cursor-pointer bg-red-50 dark:bg-red-950/50 hover:bg-red-100 px-2.5 py-1 rounded-md transition-colors border border-red-200 dark:border-red-900/40"
                title="Fetch official photo using CarImagery API"
              >
                <Zap className={`w-3 h-3 ${isFetchingApiImage ? 'animate-spin' : ''}`} />
                <span>{isFetchingApiImage ? 'Connecting CarImagery...' : '⚡ Auto-Fetch Photo via CarImagery API'}</span>
              </button>
            </div>

            {apiSyncedNotice && (
              <div className="mb-2 p-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>{apiSyncedNotice}</span>
              </div>
            )}

            <input
              id="input-car-image"
              type="url"
              value={formData.imageUrl}
              onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
              placeholder="https://..."
            />
            {formData.imageUrl && (
              <div className="mt-2.5 flex items-center gap-3 p-2 bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-700">
                <img 
                  src={formData.imageUrl} 
                  alt="Car preview" 
                  className="w-20 h-12 object-cover rounded border border-zinc-300 dark:border-zinc-700 shrink-0" 
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80';
                  }}
                />
                <div className="overflow-hidden">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">Preview Image URL:</span>
                  <span className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate block font-mono">
                    {formData.imageUrl}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="submit-add-car-btn"
              type="submit"
              className="px-5 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save & Add to Comparison
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
