import React, { useState } from 'react';
import { CarPart } from '../types';
import { getAccuratePartImage } from '../utils/partImages';
import { X, Check } from 'lucide-react';

interface AddPartModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPart: (part: CarPart) => void;
}

export const AddPartModal: React.FC<AddPartModalProps> = ({
  isOpen,
  onClose,
  onAddPart
}) => {
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: 'Brakes & Rotors' as CarPart['category'],
    partNumber: 'CUST-PERF-01',
    price: 1200,
    imageUrl: '',
    overallRating: 4.8,
    reviewCount: 150,
    verifiedBuyerScore: 95,
    durabilityScore: 9.0,
    buildMaterial: 'Billet 6061-T6 Aluminum',
    warranty: '2 Years Manufacturer',
    easeOfInstallation: 'DIY Intermediate' as CarPart['easeOfInstallation'],
    performanceGain: '+25 HP / Enhanced heat dissipation',
    noiseVibrationHarshness: 'Sport Aggressive' as CarPart['noiseVibrationHarshness'],
    qualityScore: 90,
    compatibleVehicles: ['Universal / Multi-Fitment'],
    description: 'Custom aftermarket performance component designed for track and spirited road driving.'
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.brand) return;

    const newPart: CarPart = {
      ...formData,
      imageUrl: formData.imageUrl.trim() || getAccuratePartImage(formData.category, formData.name),
      id: `custom-part-${Date.now()}`,
      reviews: [
        {
          id: `r-custom-1`,
          author: 'Verified Enthusiast',
          verifiedBuyer: true,
          date: 'Just now',
          rating: formData.overallRating,
          headline: 'High quality construction and noticeable improvement',
          comment: formData.description,
          helpfulCount: 12
        }
      ]
    };

    onAddPart(newPart);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="add-part-modal"
        className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-red-100 dark:border-zinc-800 overflow-hidden text-zinc-900 dark:text-zinc-100 transition-colors"
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 bg-linear-to-r from-red-600 to-red-700 text-white flex items-center justify-between">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white">
              Catalog Addition
            </span>
            <h2 className="text-2xl font-bold tracking-tight mt-1 text-white font-condensed uppercase">
              Add Performance Part
            </h2>
          </div>
          <button
            id="close-add-part-modal"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[70vh] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Part Name *</label>
              <input
                id="input-part-name"
                required
                type="text"
                placeholder="e.g. Forged Big Brake Upgrade"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Brand / Manufacturer *</label>
              <input
                id="input-part-brand"
                required
                type="text"
                placeholder="e.g. Apex Racing Engineering"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Category</label>
              <select
                id="input-part-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as CarPart['category'] })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              >
                <option value="Brakes & Rotors">Brakes & Rotors</option>
                <option value="Turbos & Superchargers">Turbos & Superchargers</option>
                <option value="Suspension & Coilovers">Suspension & Coilovers</option>
                <option value="Exhaust Systems">Exhaust Systems</option>
                <option value="Performance Tires">Performance Tires</option>
                <option value="Cold Air Intake">Cold Air Intake</option>
                <option value="ECU Tuning & Electronics">ECU Tuning & Electronics</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Price ($ USD)</label>
              <input
                id="input-part-price"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
              />
            </div>
          </div>

          <div className="p-4 bg-red-50/50 dark:bg-zinc-800/80 rounded-xl border border-red-100 dark:border-zinc-700">
            <h4 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider mb-3">
              Quality & Review Metrics
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Review Rating (1-5)</label>
                <input
                  id="input-part-rating"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={formData.overallRating}
                  onChange={(e) => setFormData({ ...formData, overallRating: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Reviews Count</label>
                <input
                  id="input-part-reviews-count"
                  type="number"
                  value={formData.reviewCount}
                  onChange={(e) => setFormData({ ...formData, reviewCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Verified % Rec.</label>
                <input
                  id="input-part-verified"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.verifiedBuyerScore}
                  onChange={(e) => setFormData({ ...formData, verifiedBuyerScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Quality Score (0-100)</label>
                <input
                  id="input-part-quality-score"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.qualityScore}
                  onChange={(e) => setFormData({ ...formData, qualityScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Build Material</label>
              <input
                id="input-part-material"
                type="text"
                placeholder="e.g. Titanium, Carbon Fiber, 6061 Aluminum"
                value={formData.buildMaterial}
                onChange={(e) => setFormData({ ...formData, buildMaterial: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1">Performance Gain</label>
              <input
                id="input-part-gain"
                type="text"
                placeholder="e.g. +35 HP, -15% braking distance"
                value={formData.performanceGain}
                onChange={(e) => setFormData({ ...formData, performanceGain: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-red-500"
              />
            </div>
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
              id="submit-add-part-btn"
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
