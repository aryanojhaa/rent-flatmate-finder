import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { Home, PlusSquare, MapPin, DollarSign, Calendar, MessageSquare, Check, X, Loader2, Sparkles, User, AlertCircle, RefreshCw } from 'lucide-react';

export const Dashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [listings, setListings] = useState([]);
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  const fetchData = useCallback(async () => {
    try {
      const [listingsRes, interestsRes] = await Promise.all([
        api.get(`/listings?ownerId=${user.id}`),
        api.get('/interests')
      ]);
      setListings(listingsRes.data);
      setInterests(interestsRes.data);
    } catch (err) {
      showToast('Error fetching dashboard details', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFillListing = async (listingId) => {
    setActionLoading(prev => ({ ...prev, [listingId]: true }));
    try {
      await api.put(`/listings/${listingId}/fill`);
      showToast('Listing marked as filled!', 'success');
      
      // Update local state
      setListings(prev =>
        prev.map(l => (l._id === listingId ? { ...l, isFilled: true } : l))
      );
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to update listing status.';
      showToast(errMsg, 'error');
    } finally {
      setActionLoading(prev => ({ ...prev, [listingId]: false }));
    }
  };

  const handleRequestStatus = async (requestId, status) => {
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      await api.put(`/interests/${requestId}`, { status });
      showToast(`Interest request ${status} successfully!`, 'success');
      
      // Refresh data to update status badges
      await fetchData();
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to update request status.';
      showToast(errMsg, 'error');
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const getScoreBadgeColor = (score) => {
    if (score >= 80) return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
    if (score >= 50) return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
    return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
  };

  if (loading) {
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
    <div className="space-y-10 relative">
      <div className="absolute top-[-10%] left-[-10%] w-[350px] h-[350px] bg-indigo-500/5 rounded-full blur-[90px] pointer-events-none"></div>

      {/* Header Widget */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/30 border border-white/5 rounded-2xl p-6 backdrop-blur-sm">
        <div>
          <h2 className="text-3xl font-extrabold text-white">Owner Dashboard</h2>
          <p className="text-sm text-slate-400 mt-1">Manage listings and review AI Compatibility scoring for tenants</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={fetchData}
            className="p-3 text-slate-400 hover:text-white bg-slate-900/60 border border-slate-850 rounded-xl hover:bg-slate-800 transition-all"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            to="/owner/listings/new"
            className="flex-grow sm:flex-grow-0 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-5 rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/30 transition-all text-sm flex items-center justify-center gap-2"
          >
            <PlusSquare className="w-4 h-4" /> Post New Room
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Listings column (Left-side: 2 cols on lg) */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Home className="w-5 h-5 text-indigo-400" /> My Room Listings
          </h3>

          {listings.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center space-y-4">
              <Home className="w-12 h-12 text-slate-500 mx-auto" />
              <h4 className="text-lg font-bold text-white">No Listings Found</h4>
              <p className="text-sm text-slate-400 max-w-sm mx-auto">
                You haven't posted any room listings yet. Create one now to start receiving requests!
              </p>
              <Link
                to="/owner/listings/new"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4 rounded-xl text-sm font-semibold transition-all shadow-md"
              >
                Create Listing
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {listings.map((listing) => (
                <div key={listing._id} className="glass-card rounded-2xl p-6 flex flex-col justify-between hover:translate-y-[-2px] transition-all duration-300 relative overflow-hidden group">
                  <div className="space-y-4">
                    {/* Status indicator */}
                    <div className="flex justify-between items-center">
                      {listing.isFilled ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                          Filled
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                          Active
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500">
                        {new Date(listing.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-bold text-lg text-white capitalize leading-tight">{listing.location}</h4>
                      <span className="text-xs text-slate-400 capitalize block">
                        {listing.roomType} • {listing.furnishStatus}
                      </span>
                    </div>

                    {/* Rent & date */}
                    <div className="grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-3.5 text-xs text-slate-400">
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-500 block">RENT</span>
                        <span className="font-bold text-white text-sm">${listing.rent}/mo</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-500 block">AVAILABLE</span>
                        <span className="font-semibold text-white">{new Date(listing.availableFrom).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mark as filled button */}
                  {!listing.isFilled && (
                    <div className="mt-6 pt-1">
                      <button
                        onClick={() => handleFillListing(listing._id)}
                        disabled={actionLoading[listing._id]}
                        className="w-full bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-slate-300 py-2 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                      >
                        {actionLoading[listing._id] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          'Mark as Filled'
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Requests column (Right-side: 1 col on lg) */}
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <User className="w-5 h-5 text-blue-400" /> Tenant Requests
          </h3>

          {interests.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-slate-650 mx-auto" />
              <h4 className="text-sm font-bold text-white">No Requests Yet</h4>
              <p className="text-xs text-slate-400 max-w-[200px] mx-auto leading-relaxed">
                When tenants express interest in your listings, they will show up here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {interests.map((request) => {
                const isPending = request.status === 'pending';
                const isAccepted = request.status === 'accepted';
                const hasScore = request.compatibility && request.compatibility.score !== undefined;

                return (
                  <div key={request._id} className="glass p-5 rounded-2xl space-y-4 relative hover:border-slate-700/60 transition-all">
                    {/* Top row: Tenant name & Badge */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-white">{request.tenantId?.name || 'Anonymous Tenant'}</h4>
                        <span className="text-[10px] text-slate-500 block mt-0.5">{request.tenantId?.email}</span>
                      </div>
                      {/* Status label */}
                      {!isPending && (
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                          isAccepted ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {request.status}
                        </span>
                      )}
                    </div>

                    {/* Listing reference */}
                    <div className="text-xs text-slate-400 flex items-center gap-1 bg-slate-900/40 p-2.5 rounded-xl border border-white/5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span className="truncate">Listing: <strong className="text-slate-300 capitalize">{request.listingId?.location || 'Unknown'}</strong></span>
                    </div>

                    {/* AI Score */}
                    {hasScore && (
                      <div className={`p-3 rounded-xl border flex flex-col gap-1.5 ${getScoreBadgeColor(request.compatibility.score)}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5">
                            <Sparkles className="w-3 h-3" /> AI Compatibility
                          </span>
                          <span className="text-sm font-black">{request.compatibility.score}%</span>
                        </div>
                        <p className="text-[10px] opacity-85 leading-relaxed font-normal">{request.compatibility.explanation}</p>
                      </div>
                    )}

                    {/* Actions */}
                    {isPending ? (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <button
                          onClick={() => handleRequestStatus(request._id, 'declined')}
                          disabled={actionLoading[request._id]}
                          className="bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all"
                        >
                          {actionLoading[request._id] ? <Loader2 className="w-3 animate-spin" /> : <><X className="w-3.5 h-3.5" /> Decline</>}
                        </button>
                        <button
                          onClick={() => handleRequestStatus(request._id, 'accepted')}
                          disabled={actionLoading[request._id]}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all"
                        >
                          {actionLoading[request._id] ? <Loader2 className="w-3 animate-spin" /> : <><Check className="w-3.5 h-3.5" /> Accept</>}
                        </button>
                      </div>
                    ) : (
                      isAccepted && (
                        <Link
                          to={`/chat/${request._id}`}
                          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md"
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> Open Chat Room
                        </Link>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
