import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { Home, MapPin, DollarSign, Calendar, Info, Loader2, PlusSquare } from 'lucide-react';

export const NewListing = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [location, setLocation] = useState('');
  const [rent, setRent] = useState('');
  const [availableFrom, setAvailableFrom] = useState('');
  const [roomType, setRoomType] = useState('single'); // default single
  const [furnishStatus, setFurnishStatus] = useState('semi-furnished'); // default semi-furnished
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!location || rent === undefined || !availableFrom || !roomType || !furnishStatus) {
      showToast('Please fill in all fields', 'warning');
      return;
    }

    if (Number(rent) < 0) {
      showToast('Rent cannot be negative', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/listings', {
        location,
        rent: Number(rent),
        availableFrom,
        roomType,
        furnishStatus,
      });

      showToast('Room listing created successfully!', 'success');
      navigate('/owner/dashboard');
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to create room listing. Please try again.';
      showToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      <div className="absolute top-[30%] right-[20%] w-[300px] h-[300px] bg-indigo-500/5 rounded-full blur-[90px] pointer-events-none"></div>

      <div className="glass rounded-2xl p-8 shadow-2xl relative">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <PlusSquare className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Create Room Listing</h2>
            <p className="text-sm text-slate-400">Provide details about your room to start matching with tenants</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Location */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400" /> Location / Address
            </label>
            <input
              type="text"
              required
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
              placeholder="e.g. Paris, France"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          {/* Rent */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-slate-400" /> Monthly Rent (USD)
            </label>
            <input
              type="number"
              required
              min="0"
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
              placeholder="e.g. 850"
              value={rent}
              onChange={(e) => setRent(e.target.value)}
            />
          </div>

          {/* Available From */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" /> Available From Date
            </label>
            <input
              type="date"
              required
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 transition-colors text-sm"
              value={availableFrom}
              onChange={(e) => setAvailableFrom(e.target.value)}
            />
          </div>

          {/* Room Type & Furnishing status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
                <Home className="w-4 h-4 text-slate-400" /> Room Type
              </label>
              <select
                className="w-full bg-slate-900 border border-slate-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
              >
                <option value="single">Single Room</option>
                <option value="shared">Shared Room</option>
                <option value="studio">Studio Apartment</option>
                <option value="entire-flat">Entire Flat</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-slate-400" /> Furnishing Status
              </label>
              <select
                className="w-full bg-slate-900 border border-slate-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                value={furnishStatus}
                onChange={(e) => setFurnishStatus(e.target.value)}
              >
                <option value="furnished">Fully Furnished</option>
                <option value="semi-furnished">Semi-Furnished</option>
                <option value="unfurnished">Unfurnished</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:text-slate-400 font-semibold py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/30 flex items-center justify-center gap-2 transition-all text-sm mt-4"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <PlusSquare className="w-4 h-4" /> Create Room Listing
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
export default NewListing;
