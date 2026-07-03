import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Import Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';
import OwnerDashboard from './pages/owner/Dashboard';
import NewListing from './pages/owner/NewListing';
import ProfileSetup from './pages/tenant/ProfileSetup';
import Search from './pages/tenant/Search';
import TenantMatches from './pages/tenant/Matches';

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
            <Navbar />
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Owner Protected Routes */}
                <Route
                  path="/owner/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['owner']}>
                      <OwnerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/owner/listings/new"
                  element={
                    <ProtectedRoute allowedRoles={['owner']}>
                      <NewListing />
                    </ProtectedRoute>
                  }
                />

                {/* Tenant Protected Routes */}
                <Route
                  path="/tenant/profile/setup"
                  element={
                    <ProtectedRoute allowedRoles={['tenant']}>
                      <ProfileSetup />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tenant/search"
                  element={
                    <ProtectedRoute allowedRoles={['tenant']}>
                      <Search />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tenant/matches"
                  element={
                    <ProtectedRoute allowedRoles={['tenant']}>
                      <TenantMatches />
                    </ProtectedRoute>
                  }
                />

                {/* Shared Protected Routes */}
                <Route
                  path="/chat/:matchId"
                  element={
                    <ProtectedRoute allowedRoles={['tenant', 'owner']}>
                      <Chat />
                    </ProtectedRoute>
                  }
                />

                {/* Catch-all route */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
