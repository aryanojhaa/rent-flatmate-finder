import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { Settings, MapPin, DollarSign, Calendar, Loader2, Save } from 'lucide-react';

export const ProfileSetup = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [preferredLocation, setPreferredLocation] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [moveInDate, setMoveInDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Fetch existing profile on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/profiles/me');
        if (response.data) {
          const profile = response.data;
          setPreferredLocation(profile.preferredLocation || '');
          setBudgetMin(profile.budgetMin || '');
          setBudgetMax(profile.budgetMax || '');
          if (profile.moveInDate) {
            // Format ISO date to YYYY-MM-DD for input[type="date"]
            setMoveInDate(profile.moveInDate.split('T')[0]);
          }
        }
      } catch (err) {
        // 404 means no profile yet, which is expected for new users.
        if (err.response?.status !== 404) {
          showToast('Failed to fetch profile details', 'error');
        }
      } finally {
        setFetching(false);
      }
    };

    fetchProfile();
  }, [showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!preferredLocation || budgetMin === undefined || budgetMax === undefined || !moveInDate) {
      showToast('Please fill in all fields', 'warning');
      return;
    }

    if (Number(budgetMin) > Number(budgetMax)) {
      showToast('Minimum budget cannot be greater than maximum budget', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/profiles', {
        preferredLocation,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        moveInDate,
      });

      showToast('Profile updated successfully! Generating compatibility matches...', 'success');
      navigate('/tenant/search');
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to save profile. Please try again.';
      showToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-slate-850"></div>
          <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      <div className="absolute top-[30%] left-[20%] w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[90px] pointer-events-none"></div>
      
      <div className="glass rounded-2xl p-8 shadow-2xl relative">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Setup Tenant Profile</h2>
            <p className="text-sm text-slate-400">Specify your budget and lifestyle preferences for AI Compatibility scoring</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Preferred Location */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400" /> Preferred Location / City
            </label>
            <input
              type="text"
              required
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors text-sm"
              placeholder="e.g. Paris, France"
              value={preferredLocation}
              onChange={(e) => setPreferredLocation(e.target.value)}
            />
          </div>

          {/* Budget Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-slate-400" /> Min Budget (Monthly)
              </label>
              <input
                type="number"
                required
                min="0"
                className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors text-sm"
                placeholder="e.g. 500"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-slate-400" /> Max Budget (Monthly)
              </label>
              <input
                type="number"
                required
                min="0"
                className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors text-sm"
                placeholder="e.g. 1200"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
              />
            </div>
          </div>

          {/* Move-in Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" /> Move-in Date
            </label>
            <input
              type="date"
              required
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors text-sm"
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:text-slate-400 font-semibold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30 flex items-center justify-center gap-2 transition-all text-sm mt-4"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Profile Preferences
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
export default ProfileSetup;
