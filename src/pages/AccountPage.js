import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ChangePasswordForm from '../components/auth/ChangePasswordForm';
import './AccountPage.css';

const AccountPage = () => {
  const { user } = useAuth();
  const [showChangePassword, setShowChangePassword] = useState(false);

  const handlePasswordChangeSuccess = () => {
    setShowChangePassword(false);
    // You could add a notification here if needed
  };

  const handlePasswordChangeCancel = () => {
    setShowChangePassword(false);
  };

  return (
    <div className="account-page">
      <div className="account-container">
        <div className="account-header">
          <h1>Account Settings</h1>
          <p>Manage your account information and security settings</p>
        </div>

        <div className="account-content">
          {!showChangePassword ? (
            <>
              <div className="account-section">
                <h2>Profile Information</h2>
                <div className="profile-info">
                  <div className="info-item">
                    <label>Username</label>
                    <span>{user?.username || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <label>Email</label>
                    <span>{user?.email || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <label>Role</label>
                    <span className={`role-badge ${user?.role || 'user'}`}>
                      {user?.role || 'User'}
                    </span>
                  </div>
                  <div className="info-item">
                    <label>Last Login</label>
                    <span>
                      {user?.lastLogin
                        ? new Date(user.lastLogin).toLocaleString()
                        : 'N/A'
                      }
                    </span>
                  </div>
                </div>
              </div>

              <div className="account-section">
                <h2>Security Settings</h2>
                <div className="security-actions">
                  <div className="security-item">
                    <div className="security-info">
                      <h3>Password</h3>
                      <p>Update your account password to keep your account secure</p>
                    </div>
                    <button
                      className="change-password-btn"
                      onClick={() => setShowChangePassword(true)}
                    >
                      Change Password
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <ChangePasswordForm
              onSuccess={handlePasswordChangeSuccess}
              onCancel={handlePasswordChangeCancel}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountPage;