import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import BlobBackground from './components/BlobBackground';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import UserPortal from './pages/UserPortal';
import AdminPortal from './pages/AdminPortal';
import { AlertCircle, CheckCircle } from 'lucide-react';

// Main gateway element router
const PortalGateway = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        flexDirection: 'column',
        gap: '15px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '3px solid rgba(255, 0, 127, 0.15)',
          borderTopColor: 'var(--neon-magenta)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <span style={{ fontSize: '14px', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>
          Opening Liquid Cryptographic Tunnel...
        </span>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return user.role === 'admin' ? <AdminPortal /> : <UserPortal />;
};

// Global Notifications toaster mapping to the AuthContext stream
const GlobalToaster = () => {
  const { toasts } = useAuth();

  return (
    <div className="liquid-toast-container">
      {toasts.map((t) => (
        <div 
          key={t.id} 
          className={`liquid-toast ${t.type === 'error' ? 'liquid-toast-error' : 'liquid-toast-success'}`}
        >
          {t.type === 'error' ? (
            <AlertCircle size={18} style={{ color: 'var(--neon-red)' }} />
          ) : (
            <CheckCircle size={18} style={{ color: 'var(--neon-green)' }} />
          )}
          <span style={{ fontSize: '13px', fontWeight: 500, lineHeight: 1.4 }}>
            {t.message}
          </span>
        </div>
      ))}
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <Router>
        {/* Animated fluid blobs float behind everything */}
        <BlobBackground />
        
        {/* Dynamic header bar */}
        <Navbar />

        {/* Global Toasts notifier stream */}
        <GlobalToaster />

        {/* Main application gateways */}
        <Routes>
          <Route path="/" element={<PortalGateway />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
