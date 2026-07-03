import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { Search as SearchIcon, MapPin, DollarSign, Home, Calendar, Sparkles, AlertCircle, Send, CheckCircle2, User } from 'lucide-react';

export const Search = () => {
  const { showToast } = useToast();

  const [location, setLocation] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  
  const [listings, setListings] = useState([]);
  const [sentInterests, setSentInterests] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [submittingInterest, setSubmittingInterest] = useState({});
  const [hasProfile, setHasProfile] = useState(true);

  // Fetch tenant profile to check if setup is complete
  const checkProfileAndData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Check profile
      try {
        await api.get('/profiles/me');
        setHasProfile(true);
      } catch (err) {
        if (err.response?.status === 404) {
          setHasProfile(false);
        }
      }

      // 2. Fetch existing interest requests to mark sent ones
      const interestRes = await api.get('/interests');
      const interestListingIds = new Set(interestRes.data.map(req => req.listingId._id));
      setSentInterests(interestListingIds);

      // 3. Fetch listings (with search parameters if any)
      const params = {};
      if (location) params.location = location;
      if (budgetMin) params.budgetMin = budgetMin;
      if (budgetMax) params.budgetMax = budgetMax;

      const listingRes = await api.get('/listings', { params });
      setListings(listingRes.data);
    } catch (err) {
      showToast('Error loading search data', 'error');
    } finally {
      setLoading(false);
    }
  }, [location, budgetMin, budgetMax, showToast]);

  useEffect(() => {
    checkProfileAndData();
  }, [checkProfileAndData]);

  const handleSearch = (e) => {
    e.preventDefault();
    checkProfileAndData();
  };

  const handleExpressInterest = async (listingId) => {
    setSubmittingInterest(prev => ({ ...prev, [listingId]: true }));
    try {
      const response = await api.post('/interests', { listingId });
      showToast(response.data.message || 'Interest request sent successfully!', 'success');
      
      // Update local sent interest state
      setSentInterests(prev => {
        const next = new Set(prev);
        next.add(listingId);
        return next;
      });

      // If the compatibility is returned, we can show it or alert it
      if (response.data.compatibility) {
        const { score } = response.data.compatibility;
        if (score > 80) {
          showToast(`Outstanding Match! AI Compatibility is ${score}%. The owner has been notified.`, 'success');
        }
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to send interest request.';
      showToast(errMsg, 'error');
    } finally {
      setSubmittingInterest(prev => ({ ...prev, [listingId]: false }));
    }
  };

  const getScoreBadgeColor = (score) => {
    if (score >= 80) return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
    if (score >= 50) return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
    return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
  };

  return (
    <div className="space-y-8 relative">
      <div className="absolute top-[-10%] right-[-10%] w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Profile missing alert */}
      {!hasProfile && !loading && (
        <div className="glass border-amber-500/30 bg-amber-500/5 rounded-2xl p-4 flex items-start gap-3 animate-fade-in">
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-semibold text-white">Setup Profile Required</h4>
            <p className="text-sm text-slate-400 mt-1">
              Please{' '}
              <Link to="/tenant/profile/setup" className="text-blue-400 hover:underline font-medium">
                complete your profile setup
              </Link>{' '}
              to unlock the AI Compatibility Engine and view match scores.
            </p>
          </div>
        </div>
      )}

      {/* Filter Header */}
      <div className="glass rounded-2xl p-6 shadow-xl relative">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <SearchIcon className="w-6 h-6 text-blue-400" /> Search Match Rooms
        </h2>
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5 col-span-1 md:col-span-2">
            <label className="text-xs font-medium text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Location / City
            </label>
            <input
              type="text"
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors text-sm"
              placeholder="e.g. Paris"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5" /> Max Rent Budget
            </label>
            <input
              type="number"
              min="0"
              className="w-full bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors text-sm"
              placeholder="e.g. 1000"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all text-sm h-10 flex items-center justify-center gap-2"
          >
            Apply Filters
          </button>
        </form>
      </div>

      {/* Results Section */}
      <div>
        <h3 className="text-lg font-bold text-white mb-6">Available Room Listings</h3>
        
        {loading ? (
          // Skeleton Loaders
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-card rounded-2xl p-6 h-[300px] flex flex-col justify-between animate-pulse">
                <div className="space-y-3">
                  <div className="h-6 w-3/4 bg-slate-800 rounded-lg"></div>
                  <div className="h-4 w-1/2 bg-slate-800 rounded-lg"></div>
                </div>
                <div className="h-16 w-full bg-slate-800 rounded-xl"></div>
                <div className="h-10 w-full bg-slate-800 rounded-xl"></div>
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          // Empty State
          <div className="glass-card rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4">
            <AlertCircle className="w-12 h-12 text-slate-500 mx-auto" />
            <h4 className="text-lg font-bold text-white">No Listings Found</h4>
            <p className="text-sm text-slate-400">
              We couldn't find any rooms matching your criteria. Try adjusting your location query or budget filters.
            </p>
          </div>
        ) : (
          // Card Grid
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => {
              const hasScore = listing.compatibility && listing.compatibility.score !== undefined;
              const isSent = sentInterests.has(listing._id);

              return (
                <div key={listing._id} className="glass-card rounded-2xl p-6 flex flex-col justify-between hover:translate-y-[-2px] transition-all duration-300 relative overflow-hidden group">
                  {/* Premium Hover border glow */}
                  <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>

                  <div className="space-y-4">
                    {/* Header: Location & Rent */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-lg text-white capitalize leading-snug">{listing.location}</h4>
                        <span className="text-xs text-slate-400 capitalize flex items-center gap-1 mt-1">
                          <Home className="w-3.5 h-3.5 text-slate-500" /> {listing.roomType} • {listing.furnishStatus}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-extrabold text-blue-400">${listing.rent}</span>
                        <span className="text-[10px] text-slate-500 block">/month</span>
                      </div>
                    </div>

                    {/* Metadata details */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-400 border-y border-slate-800/80 py-2.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" /> Available: {new Date(listing.availableFrom).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1 capitalize">
                        <User className="w-3.5 h-3.5 text-slate-500" /> Owner: {listing.ownerId?.name || 'Unknown'}
                      </span>
                    </div>

                    {/* AI Score Window */}
                    {hasProfile ? (
                      hasScore ? (
                        <div className={`p-4 rounded-xl border flex flex-col gap-2 ${getScoreBadgeColor(listing.compatibility.score)}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" /> AI Compatibility
                            </span>
                            <span className="text-lg font-black">{listing.compatibility.score}%</span>
                          </div>
                          <p className="text-xs opacity-85 leading-relaxed font-normal">{listing.compatibility.explanation}</p>
                        </div>
                      ) : (
                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-xl flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                          <span className="text-xs text-slate-400">Evaluating compatibility...</span>
                        </div>
                      )
                    ) : (
                      <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-xl text-center">
                        <span className="text-xs text-slate-500">Configure profile to see AI match percentage</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-1">
                    {isSent ? (
                      <div className="w-full bg-slate-900/60 border border-slate-800 text-slate-400 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Request Sent
                      </div>
                    ) : (
                      <button
                        onClick={() => handleExpressInterest(listing._id)}
                        disabled={submittingInterest[listing._id] || !hasProfile}
                        className="w-full bg-blue-600/10 hover:bg-blue-600 border border-blue-500/30 hover:border-blue-500 text-blue-400 hover:text-white disabled:bg-slate-900/40 disabled:border-slate-800 disabled:text-slate-500 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-all"
                      >
                        {submittingInterest[listing._id] ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-4 h-4" /> Express Interest
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
export default Search;
