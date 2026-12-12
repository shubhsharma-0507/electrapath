'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  Car,
  Plus,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  AlertCircle,
  X,
  Battery,
  Zap,
  Gauge,
  Sparkles,
} from 'lucide-react';

interface IVehicle {
  _id: string;
  make: string;
  vehicleModel?: string;
  model?: string;
  batteryCapacityKwh: number;
  vehicleEfficiencyKmPerKwh: number;
  maxChargingPowerKw: number;
  isDefault?: boolean;
}

export default function VehiclesPage() {
  const { token } = useAuth();
  const { language } = useLanguage();
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<IVehicle | null>(null);

  // Form states
  const [make, setMake] = useState('Tata');
  const [model, setModel] = useState('Tiago EV');
  const [capacity, setCapacity] = useState('19.2');
  const [efficiency, setEfficiency] = useState('8.2');
  const [power, setPower] = useState('50');
  const [isDefault, setIsDefault] = useState(false);

  // Feedback states
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchVehicles = useCallback(() => {
    if (!token) return;
    fetch('/api/vehicles', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setVehicles(data.vehicles || []))
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const handleOpenAdd = () => {
    setEditingVehicle(null);
    setMake('Tata');
    setModel('Nexon EV');
    setCapacity('40.5');
    setEfficiency('6.8');
    setPower('50');
    setIsDefault(vehicles.length === 0);
    setShowAdd(true);
  };

  const handleOpenEdit = (v: IVehicle) => {
    setEditingVehicle(v);
    setMake(v.make || '');
    setModel(v.vehicleModel || v.model || '');
    setCapacity(String(v.batteryCapacityKwh || ''));
    setEfficiency(String(v.vehicleEfficiencyKmPerKwh || ''));
    setPower(String(v.maxChargingPowerKw || ''));
    setIsDefault(Boolean(v.isDefault));
    setShowAdd(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        make: make.trim(),
        vehicleModel: model.trim(),
        model: model.trim(),
        batteryCapacityKwh: parseFloat(capacity),
        vehicleEfficiencyKmPerKwh: parseFloat(efficiency),
        maxChargingPowerKw: parseFloat(power),
        isDefault,
      };

      if (editingVehicle) {
        // UPDATE EXISTING VEHICLE
        const res = await fetch(`/api/vehicles/${editingVehicle._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          setShowAdd(false);
          setEditingVehicle(null);
          fetchVehicles();
          showFeedback(language === 'hi' ? 'वाहन विवरण सफलतापूर्वक अपडेट हो गया!' : 'Vehicle details updated successfully!');
        } else {
          const err = await res.json();
          showFeedback(err.error || 'Failed to update vehicle', 'error');
        }
      } else {
        // ADD NEW VEHICLE
        const res = await fetch('/api/vehicles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...payload,
            isDefault: isDefault || vehicles.length === 0,
          }),
        });

        if (res.ok) {
          setShowAdd(false);
          fetchVehicles();
          showFeedback(language === 'hi' ? 'नया वाहन सफलतापूर्वक जोड़ा गया!' : 'New vehicle added successfully!');
        } else {
          const err = await res.json();
          showFeedback(err.error || 'Failed to add vehicle', 'error');
        }
      }
    } catch (e: any) {
      showFeedback(e.message || 'An error occurred', 'error');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const confirmPrompt = language === 'hi' 
      ? `क्या आप वाकई "${name}" को हटाना चाहते हैं?`
      : `Are you sure you want to delete "${name}"?`;
    if (!window.confirm(confirmPrompt)) return;

    try {
      const res = await fetch(`/api/vehicles/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        fetchVehicles();
        showFeedback(language === 'hi' ? 'वाहन हटा दिया गया।' : 'Vehicle removed.');
      } else {
        const err = await res.json();
        showFeedback(err.error || 'Failed to delete vehicle', 'error');
      }
    } catch (e: any) {
      showFeedback(e.message || 'An error occurred', 'error');
    }
  };

  const handleSetDefault = async (v: IVehicle) => {
    try {
      const res = await fetch(`/api/vehicles/${v._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isDefault: true }),
      });

      if (res.ok) {
        fetchVehicles();
        showFeedback(language === 'hi' ? 'डिफ़ॉल्ट वाहन सेट कर दिया गया।' : 'Default vehicle updated.');
      }
    } catch (e: any) {
      showFeedback(e.message || 'Failed to set default', 'error');
    }
  };

  const getCleanVehicleName = (v: IVehicle) => {
    const modelStr = (v.vehicleModel || v.model || '').trim();
    const makeStr = (v.make || '').trim();
    if (!makeStr) return modelStr;
    if (modelStr.toLowerCase().startsWith(makeStr.toLowerCase())) {
      return modelStr;
    }
    return `${makeStr} ${modelStr}`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            {language === 'hi' ? 'मेरे ईवी वाहन' : 'My EV Vehicles'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {language === 'hi'
              ? 'सटीक पहुँच गणना के लिए अपनी बैटरी क्षमता और दक्षता कॉन्फ़िगर करें।'
              : 'Configure your battery capacities and efficiency for exact reachability math.'}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/20 hover:scale-105 transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'hi' ? '+ नया वाहन जोड़ें' : '+ Add New Vehicle'}</span>
        </button>
      </div>

      {/* Feedback Alert */}
      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-md transition-all ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-500" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)}>
            <X className="w-4 h-4 opacity-60 hover:opacity-100" />
          </button>
        </div>
      )}

      {/* Add / Edit Form Modal / Card */}
      {showAdd && (
        <form
          onSubmit={handleSaveVehicle}
          className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-emerald-500/30 dark:border-slate-800 shadow-2xl space-y-5 text-xs animate-in fade-in slide-in-from-top-4 duration-200"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Car className="w-5 h-5 text-[#00D084]" />
              <span>
                {editingVehicle
                  ? language === 'hi'
                    ? 'वाहन विनिर्देश अपडेट करें'
                    : 'Update EV Vehicle Specification'
                  : language === 'hi'
                  ? 'नया ईवी वाहन जोड़ें'
                  : 'Add EV Vehicle Specification'}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowAdd(false);
                setEditingVehicle(null);
              }}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                {language === 'hi' ? 'निर्माता / कंपनी (Make)' : 'Make'}
              </label>
              <input
                type="text"
                required
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="Tata, MG, Hyundai, Tesla..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                {language === 'hi' ? 'मॉडल (Model)' : 'Model'}
              </label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Tiago EV, Nexon EV, ZS EV, Ioniq 5..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                {language === 'hi' ? 'बैटरी क्षमता (kWh)' : 'Battery Capacity (kWh)'}
              </label>
              <input
                type="number"
                step="0.1"
                min="5"
                max="200"
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="19.2, 40.5, 72.6..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                {language === 'hi' ? 'वाहन दक्षता (km/kWh)' : 'Efficiency (km/kWh)'}
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="15"
                required
                value={efficiency}
                onChange={(e) => setEfficiency(e.target.value)}
                placeholder="6.5, 7.8, 8.2..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                {language === 'hi' ? 'अधिकतम डीसी चार्जिंग पावर (kW)' : 'Max DC Charging Power (kW)'}
              </label>
              <input
                type="number"
                step="1"
                min="10"
                max="350"
                required
                value={power}
                onChange={(e) => setPower(e.target.value)}
                placeholder="50, 60, 150..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="isDefaultCheck"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
              <label htmlFor="isDefaultCheck" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                {language === 'hi' ? 'इस वाहन को डिफ़ॉल्ट बनाएं' : 'Set as default vehicle for calculations'}
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/20 hover:scale-[1.01] transition-all"
            >
              {editingVehicle
                ? language === 'hi'
                  ? 'अपडेट सहेजें (Save Changes)'
                  : 'Save Changes'
                : language === 'hi'
                ? 'वाहन प्रोफ़ाइल जोड़ें (Save Profile)'
                : 'Save Vehicle Profile'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAdd(false);
                setEditingVehicle(null);
              }}
              className="px-5 py-3.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {language === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      {/* Vehicle Cards Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800">
          <Car className="w-8 h-8 text-[#00D084] mx-auto animate-pulse mb-2" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {language === 'hi' ? 'वाहन लोड हो रहे हैं...' : 'Loading vehicles...'}
          </p>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
          <Car className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <div>
            <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-200">
              {language === 'hi' ? 'कोई ईवी वाहन नहीं मिला' : 'No EV Vehicles Added Yet'}
            </h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {language === 'hi'
                ? 'अपनी बैटरी और रेंज की सटीक गणना के लिए अपना पहला वाहन जोड़ें।'
                : 'Add your electric vehicle to enable personalized battery reachability and charging predictions.'}
            </p>
          </div>
          <button
            onClick={handleOpenAdd}
            className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'hi' ? 'पहला वाहन जोड़ें' : 'Add First Vehicle'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {vehicles.map((v) => {
            const cleanName = getCleanVehicleName(v);
            return (
              <div
                key={v._id}
                className="group relative bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 text-[#00D084] flex items-center justify-center flex-shrink-0 border border-emerald-100 dark:border-emerald-900/50 shadow-sm">
                        <Car className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-lg text-slate-900 dark:text-white leading-tight">
                          {cleanName}
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {v.make}
                        </p>
                      </div>
                    </div>

                    {v.isDefault ? (
                      <span className="text-[10px] font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/50 dark:border-emerald-800 shadow-sm flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current" />
                        <span>DEFAULT</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSetDefault(v)}
                        className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-emerald-300 transition-colors"
                        title="Set as default vehicle"
                      >
                        {language === 'hi' ? 'डिफ़ॉल्ट बनाएं' : 'Make Default'}
                      </button>
                    )}
                  </div>

                  {/* Specs */}
                  <div className="grid grid-cols-3 gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800/80 text-center">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                        <Battery className="w-3 h-3 text-[#00D084]" />
                        <span>Cap.</span>
                      </p>
                      <p className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                        {v.batteryCapacityKwh} <span className="text-[9px] font-normal text-slate-400">kWh</span>
                      </p>
                    </div>

                    <div className="border-x border-slate-200 dark:border-slate-700/60">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                        <Gauge className="w-3 h-3 text-cyan-500" />
                        <span>Effic.</span>
                      </p>
                      <p className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                        {v.vehicleEfficiencyKmPerKwh} <span className="text-[9px] font-normal text-slate-400">km/u</span>
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                        <Zap className="w-3 h-3 text-amber-500" />
                        <span>Max DC</span>
                      </p>
                      <p className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                        {v.maxChargingPowerKw || 50} <span className="text-[9px] font-normal text-slate-400">kW</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons: UPDATE (Edit) & DELETE */}
                <div className="flex items-center justify-end gap-2 pt-4 mt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    onClick={() => handleOpenEdit(v)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 dark:bg-slate-800 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-400 transition-all flex items-center gap-1.5 border border-slate-200/60 dark:border-slate-700"
                    title="Edit vehicle specifications"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{language === 'hi' ? 'अपडेट / एडिट' : 'Update / Edit'}</span>
                  </button>

                  <button
                    onClick={() => handleDelete(v._id, cleanName)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/50 transition-colors flex items-center gap-1 border border-rose-200/50 dark:border-rose-900/50"
                    title="Delete vehicle"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{language === 'hi' ? 'हटाएं' : 'Delete'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
