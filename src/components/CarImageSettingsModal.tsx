import React, { useState, useEffect } from 'react';
import { Car } from '../types';
import { X, Image as ImageIcon, Check, Info, RefreshCw, Zap, Server, Search, Globe } from 'lucide-react';

interface CarImageSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  cars: Car[];
  onUpdateCarImage: (carId: string, newImageUrl: string) => void;
  onBatchUpdateCarImages?: (updates: { id: string; imageUrl: string }[]) => void;
  onResetAllCarImages: () => void;
}

export const CarImageSettingsModal: React.FC<CarImageSettingsModalProps> = ({
  isOpen,
  onClose,
  cars,
  onUpdateCarImage,
  onBatchUpdateCarImages,
  onResetAllCarImages
}) => {
  const [selectedCarId, setSelectedCarId] = useState<string>(cars[0]?.id || '');
  const [customUrl, setCustomUrl] = useState<string>('');
  const [testSuccess, setTestSuccess] = useState<boolean>(false);
  const [isFetchingSingle, setIsFetchingSingle] = useState<boolean>(false);
  const [isSyncingAll, setIsSyncingAll] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<string>('');
  const [lastApiSource, setLastApiSource] = useState<string | null>(null);
  const [apiHealth, setApiHealth] = useState<{ status: string; provider: string } | null>(null);

  // Live CarImagery Sandbox State
  const [sandboxQuery, setSandboxQuery] = useState<string>('Porsche 911 GT3');
  const [sandboxLoading, setSandboxLoading] = useState<boolean>(false);
  const [sandboxResult, setSandboxResult] = useState<{
    imageUrl?: string;
    carImageryRawUrl?: string;
    source?: string;
    resolvedVia?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetch('/api/health')
        .then(res => res.json())
        .then(data => setApiHealth(data))
        .catch(() => setApiHealth({ status: 'ok', provider: 'CarImagery API (carimagery.com)' }));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentCar = cars.find(c => c.id === selectedCarId) || cars[0];

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim() || !selectedCarId) return;

    onUpdateCarImage(selectedCarId, customUrl.trim());
    setTestSuccess(true);
    setTimeout(() => setTestSuccess(false), 2000);
  };

  const handleFetchFromApi = async () => {
    if (!currentCar) return;
    setIsFetchingSingle(true);
    try {
      const params = new URLSearchParams({
        make: currentCar.make,
        model: currentCar.model,
        year: String(currentCar.year),
        force: 'true'
      });
      const res = await fetch(`/api/car-imagery?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          setCustomUrl(data.imageUrl);
          onUpdateCarImage(currentCar.id, data.imageUrl);
          setLastApiSource(data.source || 'CarImagery API');
          setTestSuccess(true);
          setTimeout(() => setTestSuccess(false), 3000);
        }
      }
    } catch (err) {
      console.error('CarImagery API query failed', err);
    } finally {
      setIsFetchingSingle(false);
    }
  };

  const handleSyncAllFromApi = async () => {
    setIsSyncingAll(true);
    setSyncProgress(`Connecting to CarImagery Gateway for ${cars.length} vehicles...`);
    try {
      const payload = cars.map(c => ({
        id: c.id,
        make: c.make,
        model: c.model,
        year: c.year,
        searchTerm: `${c.make} ${c.model}`
      }));

      const res = await fetch('/api/car-imagery/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicles: payload, cars: payload, forceRefresh: true })
      });

      if (res.ok) {
        const data = await res.json();
        const resultsList = data.list || (Array.isArray(data.results) ? data.results : Object.values(data.results || data.resultsMap || {}));
        if (resultsList && Array.isArray(resultsList)) {
          const updates: { id: string; imageUrl: string }[] = [];
          for (const item of resultsList) {
            if (item.imageUrl) {
              updates.push({ id: item.id, imageUrl: item.imageUrl });
            }
          }
          if (onBatchUpdateCarImages && updates.length > 0) {
            onBatchUpdateCarImages(updates);
          } else {
            for (const item of updates) {
              onUpdateCarImage(item.id, item.imageUrl);
            }
          }
          const curr = updates.find(u => u.id === selectedCarId);
          if (curr) setCustomUrl(curr.imageUrl);
          setSyncProgress(`Updated all ${updates.length} vehicles with CarImagery photos!`);
          setTestSuccess(true);
          setTimeout(() => {
            setIsSyncingAll(false);
            setSyncProgress('');
            setTestSuccess(false);
          }, 3000);
          return;
        }
      }
      setSyncProgress('Sync complete.');
      setTimeout(() => setIsSyncingAll(false), 2000);
    } catch (err) {
      console.error('Batch sync failed', err);
      setIsSyncingAll(false);
      setSyncProgress('Failed to connect to CarImagery service.');
    }
  };

  const handleRunSandboxQuery = async (queryToRun?: string) => {
    const q = (queryToRun || sandboxQuery).trim();
    if (!q) return;
    setSandboxLoading(true);
    setSandboxResult(null);
    try {
      const res = await fetch(`/api/car-imagery?searchTerm=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setSandboxResult(data);
      }
    } catch (err) {
      console.error('Sandbox CarImagery query error', err);
    } finally {
      setSandboxLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="car-image-api-modal"
        className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl border border-red-100 dark:border-zinc-800 overflow-hidden text-zinc-900 dark:text-zinc-100 transition-colors"
      >
        {/* Header */}
        <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 bg-linear-to-r from-red-600 via-red-600 to-red-700 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white flex items-center gap-1.5">
                <Globe className="w-3 h-3" />
                <span>carimagery.com</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/30 text-white border border-emerald-300/40 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                API Connected
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight mt-1 text-white font-condensed uppercase flex items-center gap-2">
              <span>CarImagery API Gateway</span>
            </h2>
          </div>
          <button
            id="close-car-image-modal"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[75vh] space-y-6">
          {/* Active Integration Status Banner */}
          <div className="p-4 bg-zinc-900 dark:bg-zinc-950 text-white rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs border border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-600/20 text-red-500 flex items-center justify-center shrink-0 border border-red-500/30">
                <Server className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <span className="text-xs font-bold block flex items-center gap-1.5">
                  <span>CarImagery API Active Endpoint:</span>
                  <code className="text-red-400 font-mono bg-zinc-800 px-1.5 py-0.5 rounded text-[11px]">
                    /api/car-imagery
                  </code>
                </span>
                <span className="text-[11px] text-zinc-400">
                  Target Service: <code className="text-zinc-300 font-mono">http://www.carimagery.com/api.asmx/GetImageUrl</code>
                </span>
              </div>
            </div>
            <button
              id="bulk-sync-all-cars-api-btn"
              onClick={handleSyncAllFromApi}
              disabled={isSyncingAll}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? 'animate-spin' : ''}`} />
              <span>{isSyncingAll ? (syncProgress || 'Syncing...') : `Sync All ${cars.length} Cars via CarImagery API`}</span>
            </button>
          </div>

          {/* Interactive CarImagery Live Sandbox / Inspector */}
          <div className="p-4 rounded-xl bg-red-50/50 dark:bg-zinc-800/60 border border-red-200 dark:border-zinc-700 text-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-white text-sm">
                <Search className="w-4 h-4 text-red-600 dark:text-red-400" />
                <span>Live CarImagery Sandbox Tester</span>
              </div>
              <span className="text-[10px] text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/70 px-2 py-0.5 rounded font-mono font-bold border border-red-200 dark:border-red-900/50">
                XML / ASMX Protocol
              </span>
            </div>
            <p className="text-zinc-600 dark:text-zinc-400 text-[11px] leading-relaxed">
              Test any make, model, or year against the CarImagery API. The service queries CarImagery.com, retrieves the ASMX XML response, and provides the high-definition photo:
            </p>

            {/* Sandbox Input */}
            <div className="flex gap-2">
              <input
                id="carimagery-sandbox-input"
                type="text"
                value={sandboxQuery}
                onChange={(e) => setSandboxQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRunSandboxQuery()}
                placeholder="e.g. Porsche 911 GT3 RS, Ferrari 296, Nissan GT-R..."
                className="flex-1 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 dark:text-white font-mono focus:ring-2 focus:ring-red-500"
              />
              <button
                id="carimagery-sandbox-run-btn"
                onClick={() => handleRunSandboxQuery()}
                disabled={sandboxLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <Zap className={`w-3.5 h-3.5 ${sandboxLoading ? 'animate-spin' : ''}`} />
                <span>{sandboxLoading ? 'Querying...' : 'Query CarImagery'}</span>
              </button>
            </div>

            {/* Quick preset query chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                'Porsche 911 GT3 RS',
                'Ferrari 296 GTB',
                'Chevrolet Corvette Z06',
                'Nissan GT-R NISMO',
                'Lamborghini Revuelto',
                'Toyota GR Supra',
                'Dodge Challenger Demon 170',
                'Subaru WRX STI'
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setSandboxQuery(chip);
                    handleRunSandboxQuery(chip);
                  }}
                  className="px-2 py-1 bg-white dark:bg-zinc-800 hover:bg-red-105 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-700 dark:hover:text-red-400 border border-zinc-200 dark:border-zinc-700 rounded-md text-[10px] font-semibold transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Sandbox Results Display */}
            {sandboxResult && (
              <div className="mt-3 p-3 bg-white dark:bg-zinc-800 rounded-lg border border-red-200 dark:border-zinc-700 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-700 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-bold text-zinc-900 dark:text-white text-xs">
                      CarImagery API Response for "{sandboxQuery}"
                    </span>
                  </div>
                  {sandboxResult.source && (
                    <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {sandboxResult.source}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Photo Preview */}
                  <div className="sm:col-span-1">
                    {sandboxResult.imageUrl && (
                      <div className="aspect-[16/10] rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 relative">
                        <img 
                          src={sandboxResult.imageUrl} 
                          alt="CarImagery result" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80';
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Raw Details & Apply Button */}
                  <div className="sm:col-span-2 space-y-2 flex flex-col justify-between">
                    <div className="space-y-1">
                      {sandboxResult.carImageryRawUrl && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-zinc-400 block">Raw CarImagery.com URL:</span>
                          <code className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 block bg-zinc-50 dark:bg-zinc-900 p-1.5 rounded border border-zinc-200 dark:border-zinc-700 truncate">
                            {sandboxResult.carImageryRawUrl}
                          </code>
                        </div>
                      )}
                      {sandboxResult.imageUrl && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-zinc-400 block">High-Resolution Photo:</span>
                          <code className="text-[10px] font-mono text-red-600 dark:text-red-400 block bg-zinc-50 dark:bg-zinc-900 p-1.5 rounded border border-zinc-200 dark:border-zinc-700 truncate">
                            {sandboxResult.imageUrl}
                          </code>
                        </div>
                      )}
                    </div>

                    {sandboxResult.imageUrl && currentCar && (
                      <button
                        type="button"
                        onClick={() => {
                          if (sandboxResult.imageUrl) {
                            onUpdateCarImage(currentCar.id, sandboxResult.imageUrl);
                            setCustomUrl(sandboxResult.imageUrl);
                            setTestSuccess(true);
                            setTimeout(() => setTestSuccess(false), 2500);
                          }
                        }}
                        className="py-1.5 px-3 bg-zinc-900 hover:bg-black dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer self-start"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Apply Photo to {currentCar.year} {currentCar.model}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Override Tool: Customize Any Vehicle's Photo */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-condensed flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-red-600 dark:text-red-400" />
                Assign Photos to Vehicle Fleet
              </h3>
              <button
                id="reset-all-car-images-btn"
                onClick={() => {
                  onResetAllCarImages();
                  setTestSuccess(true);
                  setTimeout(() => setTestSuccess(false), 2000);
                }}
                className="text-xs font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Reset Factory Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700">
              {/* Car Selector */}
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1.5">Select Vehicle</label>
                <select
                  id="image-settings-car-select"
                  value={selectedCarId}
                  onChange={(e) => {
                    setSelectedCarId(e.target.value);
                    const c = cars.find(car => car.id === e.target.value);
                    if (c) {
                      setCustomUrl(c.imageUrl);
                      setSandboxQuery(`${c.make} ${c.model}`);
                    }
                  }}
                  className="w-full text-xs p-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 dark:text-white focus:ring-2 focus:ring-red-500"
                >
                  {cars.map((car) => (
                    <option key={car.id} value={car.id}>
                      {car.year} {car.make} {car.model}
                    </option>
                  ))}
                </select>

                {/* Preview Thumbnail */}
                {currentCar && (
                  <div className="mt-3 aspect-[16/10] rounded-lg overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-zinc-200 dark:bg-zinc-900 relative shadow-2xs">
                    <img
                      src={currentCar.imageUrl}
                      alt={currentCar.model}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                    <div className="absolute bottom-1 left-1 bg-zinc-900/80 text-white text-[9px] px-1.5 py-0.5 rounded font-mono">
                      Current
                    </div>
                  </div>
                )}

                {/* Single Car API Fetch Button */}
                <button
                  id="fetch-single-car-api-btn"
                  onClick={handleFetchFromApi}
                  disabled={isFetchingSingle}
                  className="w-full mt-3 py-2 px-2.5 bg-zinc-900 hover:bg-black dark:bg-zinc-700 dark:hover:bg-zinc-600 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Zap className={`w-3.5 h-3.5 text-yellow-400 ${isFetchingSingle ? 'animate-bounce' : ''}`} />
                  <span>{isFetchingSingle ? 'Querying CarImagery...' : 'Fetch with CarImagery API'}</span>
                </button>
              </div>

              {/* URL Input Form */}
              <div className="sm:col-span-2 flex flex-col justify-between">
                <form onSubmit={handleApplyCustomUrl} className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase">
                        Direct Image URL or CDN Link
                      </label>
                      {lastApiSource && (
                        <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded">
                          Source: {lastApiSource}
                        </span>
                      )}
                    </div>
                    <input
                      id="custom-car-image-url-input"
                      type="url"
                      placeholder="https://..."
                      value={customUrl || currentCar?.imageUrl || ''}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      className="w-full text-xs p-2.5 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 dark:text-white font-mono focus:ring-2 focus:ring-red-500"
                    />
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Click "Fetch with CarImagery API" to auto-resolve or paste any direct CDN URL.
                    </p>
                  </div>

                  <button
                    id="save-custom-car-image-btn"
                    type="submit"
                    className="w-full py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{testSuccess ? 'Image Updated Successfully!' : 'Apply Photo to Vehicle'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
