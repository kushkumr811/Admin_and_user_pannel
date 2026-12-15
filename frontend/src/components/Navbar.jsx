import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, ShieldCheck, User } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <nav className="liquid-navbar">
      <div className="liquid-brand">
        <div style={{
          width: '32px',
          height: '32px',
          background: 'var(--primary-glow)',
          borderRadius: '40% 60% 75% 25% / 40% 50% 60% 50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 5px 15px rgba(255, 0, 127, 0.4)'
        }}>
          💧
        </div>
        <span>EMPLOYEE MANAGEMENT</span>
      </div>

      <div className="nav-links">
        <div className="nav-user-info">
          {user.role === 'admin' ? (
            <ShieldCheck size={16} className="badge-present" style={{ color: 'var(--neon-cyan)' }} />
          ) : (
            <User size={16} style={{ color: 'var(--neon-magenta)' }} />
          )}
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            {user.name}
          </span>
          <span style={{
            fontSize: '10px',
            textTransform: 'uppercase',
            fontWeight: 800,
            letterSpacing: '0.05em',
            padding: '3px 8px',
            background: user.role === 'admin' 
              ? 'rgba(0, 240, 255, 0.15)' 
              : 'rgba(255, 0, 127, 0.15)',
            border: `1px solid ${user.role === 'admin' ? 'rgba(0, 240, 255, 0.3)' : 'rgba(255, 0, 127, 0.3)'}`,
            borderRadius: '20px',
            color: user.role === 'admin' ? 'var(--neon-cyan)' : 'var(--neon-magenta)'
          }}>
            {user.role}
          </span>
        </div>

        <button 
          onClick={logout} 
          className="liquid-button liquid-button-danger"
          style={{ 
            padding: '8px 16px', 
            borderRadius: '20px', 
            fontSize: '12px',
            boxShadow: '0 4px 12px rgba(255, 51, 102, 0.2)' 
          }}
        >
          <LogOut size={13} />
          <span>Exit</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
