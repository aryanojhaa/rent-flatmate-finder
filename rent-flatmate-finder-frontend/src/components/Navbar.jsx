import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Menu, X, LogOut, Sparkles, User as UserIcon, Home, Search, MessageSquare, PlusSquare, Settings } from 'lucide-react';

export const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsOpen(false);
  };

  const navClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 ${
      isActive
        ? 'bg-blue-600/10 border border-blue-500/30 text-blue-400'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/40 border border-transparent'
    }`;

  return (
    <nav className="glass sticky top-0 z-40 border-b border-white/5 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-white group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span>Match<span className="text-blue-500">Mates</span></span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {user.role === 'tenant' && (
                  <>
                    <NavLink to="/tenant/search" className={navClass}>
                      <Search className="w-4 h-4" /> Search Rooms
                    </NavLink>
                    <NavLink to="/tenant/matches" className={navClass}>
                      <MessageSquare className="w-4 h-4" /> My Matches
                    </NavLink>
                    <NavLink to="/tenant/profile/setup" className={navClass}>
                      <Settings className="w-4 h-4" /> Profile Setup
                    </NavLink>
                  </>
                )}

                {user.role === 'owner' && (
                  <>
                    <NavLink to="/owner/dashboard" className={navClass}>
                      <Home className="w-4 h-4" /> Dashboard
                    </NavLink>
                    <NavLink to="/owner/listings/new" className={navClass}>
                      <PlusSquare className="w-4 h-4" /> Post Room
                    </NavLink>
                  </>
                )}

                {/* Profile Widget */}
                <div className="flex items-center gap-3 border-l border-slate-800 pl-4 ml-2">
                  <div className="flex flex-col text-right">
                    <span className="text-sm font-medium text-white">{user.name}</span>
                    <span className="text-xs text-slate-400 capitalize">{user.role}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all duration-200"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-slate-300 hover:text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden glass border-b border-white/5 animate-fade-in">
          <div className="px-2 pt-2 pb-4 space-y-1 sm:px-3">
            {isAuthenticated ? (
              <>
                <div className="px-3 py-2 mb-2 border-b border-slate-800 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-blue-400 font-bold uppercase">
                    {user.name[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{user.name}</div>
                    <div className="text-xs text-slate-400 capitalize">{user.role}</div>
                  </div>
                </div>

                {user.role === 'tenant' && (
                  <>
                    <Link to="/tenant/search" className="block px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-base" onClick={() => setIsOpen(false)}>
                      Search Rooms
                    </Link>
                    <Link to="/tenant/matches" className="block px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-base" onClick={() => setIsOpen(false)}>
                      My Matches
                    </Link>
                    <Link to="/tenant/profile/setup" className="block px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-base" onClick={() => setIsOpen(false)}>
                      Profile Setup
                    </Link>
                  </>
                )}

                {user.role === 'owner' && (
                  <>
                    <Link to="/owner/dashboard" className="block px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-base" onClick={() => setIsOpen(false)}>
                      Dashboard
                    </Link>
                    <Link to="/owner/listings/new" className="block px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-base" onClick={() => setIsOpen(false)}>
                      Post Room
                    </Link>
                  </>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg text-base font-medium mt-4 border-t border-slate-800/50 pt-3"
                >
                  <LogOut className="w-5 h-5" /> Sign Out
                </button>
              </>
            ) : (
              <div className="space-y-2 px-3 pt-2">
                <Link
                  to="/login"
                  className="block text-center border border-slate-700 text-slate-300 hover:text-white py-2 rounded-lg text-base font-medium"
                  onClick={() => setIsOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="block text-center bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg text-base font-medium shadow-md"
                  onClick={() => setIsOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
export default Navbar;
