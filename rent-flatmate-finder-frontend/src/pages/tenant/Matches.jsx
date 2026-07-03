import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { MessageSquare, Calendar, Home, DollarSign, Loader2, ArrowRight, ClipboardList, CheckCircle2, XCircle, Clock } from 'lucide-react';

export const Matches = () => {
  const { showToast } = useToast();
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInterests = async () => {
    try {
      const response = await api.get('/interests');
      setInterests(response.data);
    } catch (err) {
      showToast('Failed to load matches history', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterests();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5" /> Accepted
          </span>
        );
      case 'declined':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold uppercase tracking-wider">
            <XCircle className="w-3.5 h-3.5" /> Declined
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5" /> Pending
          </span>
        );
    }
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
    <div className="max-w-4xl mx-auto py-6 px-4 space-y-8 relative">
      <div className="absolute top-[-10%] left-[-10%] w-[350px] h-[350px] bg-blue-500/5 rounded-full blur-[90px] pointer-events-none"></div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-white">My Matches</h2>
          <p className="text-sm text-slate-400 mt-1">Track room interest requests and chat with property owners</p>
        </div>
      </div>

      {interests.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4">
          <ClipboardList className="w-12 h-12 text-slate-500 mx-auto" />
          <h4 className="text-lg font-bold text-white">No Interests Expressed Yet</h4>
          <p className="text-sm text-slate-400">
            Once you find rooms that fit your lifestyle, express interest to start matching!
          </p>
          <Link
            to="/tenant/search"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 px-6 rounded-xl shadow-md transition-all text-sm"
          >
            Browse Listings <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {interests.map((interest) => {
            const listing = interest.listingId;
            if (!listing) return null; // Safe guard against deleted listings

            return (
              <div key={interest._id} className="glass-card rounded-2xl p-6 flex flex-col justify-between hover:translate-y-[-2px] transition-all duration-300 relative overflow-hidden group">
                <div className="space-y-4">
                  {/* Status header */}
                  <div className="flex justify-between items-center">
                    {getStatusBadge(interest.status)}
                    <span className="text-[10px] text-slate-500">
                      Sent {new Date(interest.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Listing Details */}
                  <div className="space-y-1">
                    <h4 className="font-bold text-lg text-white capitalize leading-tight">{listing.location}</h4>
                    <p className="text-xs text-slate-400 capitalize flex items-center gap-1">
                      <Home className="w-3.5 h-3.5 text-slate-500" /> {listing.roomType} • {listing.furnishStatus}
                    </p>
                  </div>

                  {/* Financial & Time details */}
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

                {/* Accept Actions (i.e. Chat Room Link) */}
                <div className="mt-6 pt-1">
                  {interest.status === 'accepted' ? (
                    <Link
                      to={`/chat/${interest._id}`}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/10 hover:shadow-emerald-500/20 transition-all"
                    >
                      <MessageSquare className="w-4 h-4" /> Chat with Owner
                    </Link>
                  ) : interest.status === 'declined' ? (
                    <div className="w-full bg-slate-900/40 border border-slate-800 text-slate-500 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center">
                      Not Available
                    </div>
                  ) : (
                    <div className="w-full bg-slate-900/60 border border-slate-800 text-slate-400 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5">
                      Awaiting Owner Approval
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default Matches;
