import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, MessageSquare, ShieldCheck, Search, Users, MapPin } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const Landing = () => {
  const { isAuthenticated, user } = useAuth();

  const getStartedLink = () => {
    if (!isAuthenticated) return '/register';
    return user.role === 'owner' ? '/owner/dashboard' : '/tenant/search';
  };

  return (
    <div className="relative overflow-hidden flex flex-col items-center">
      {/* Background radial gradients for premium feel */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto pt-12 pb-20 px-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-6 animate-fade-in">
          <Sparkles className="w-3.5 h-3.5" /> AI-Powered Flatmate Finder
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight animate-fade-in" style={{ animationDelay: '0.1s' }}>
          Find the Perfect Space with <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">AI Compatibility</span>
        </h1>
        <p className="text-lg sm:text-xl text-slate-400 mb-8 max-w-2xl mx-auto leading-relaxed animate-fade-in" style={{ animationDelay: '0.2s' }}>
          Connecting room owners and tenants using advanced compatibility matching. Chat in real-time, get instant matches, and align your lifestyle.
        </p>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <Link
            to={getStartedLink()}
            className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold px-8 py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all text-base text-center"
          >
            Get Started Free
          </Link>
          <a
            href="#features"
            className="w-full sm:w-auto glass hover:bg-slate-800/40 text-slate-300 font-semibold px-8 py-3 rounded-xl transition-all text-base border border-white/10 text-center"
          >
            How it Works
          </a>
        </div>
      </div>

      {/* Statistics Section */}
      <div className="w-full border-y border-white/5 bg-slate-900/30 backdrop-blur-sm py-12 px-4 mb-24">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div>
            <div className="text-4xl font-bold text-white mb-1.5">94%</div>
            <div className="text-sm text-slate-400">Match Accuracy Rating</div>
          </div>
          <div className="border-y md:border-y-0 md:border-x border-slate-800 py-6 md:py-0">
            <div className="text-4xl font-bold text-white mb-1.5">10k+</div>
            <div className="text-sm text-slate-400">Successful Room Matches</div>
          </div>
          <div>
            <div className="text-4xl font-bold text-white mb-1.5">&lt; 24h</div>
            <div className="text-sm text-slate-400">Average Connection Time</div>
          </div>
        </div>
      </div>

      {/* Feature Grid */}
      <div id="features" className="max-w-6xl mx-auto px-4 pb-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Engineered for Seamless Matches</h2>
          <p className="text-slate-400 max-w-lg mx-auto">Skip the awkward interviews. Our platform automates search and lifestyle matching from start to finish.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="glass-card rounded-2xl p-6 hover:translate-y-[-4px] transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-5">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">AI Matching Core</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Analyzes location preferences, budgets, schedules, and furnishing requirements to yield compatibility scores immediately.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-card rounded-2xl p-6 hover:translate-y-[-4px] transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-5">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Instant Chat Rooms</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Once an owner accepts interest, a private real-time Socket.io chat room is automatically unlocked for instant scheduling.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-card rounded-2xl p-6 hover:translate-y-[-4px] transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-purple-600/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Verified Listings</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Strict role authentication limits listing creations to property owners, guaranteeing accurate, active rentals.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Landing;
