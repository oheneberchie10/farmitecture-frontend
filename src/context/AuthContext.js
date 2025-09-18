import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('authToken'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on app start
    const initializeAuth = async () => {
      const savedToken = localStorage.getItem('authToken');
      const savedUser = localStorage.getItem('authUser');

      if (savedToken && savedUser) {
        try {
          // Set token first so API calls work
          setToken(savedToken);
          setUser(JSON.parse(savedUser));

          // Verify token is still valid
          const response = await apiService.get('/auth/verify');

          if (!response.success) {
            // Token is invalid, clear storage and state
            console.log('Token verification failed, clearing auth state');
            setToken(null);
            setUser(null);
            localStorage.removeItem('authToken');
            localStorage.removeItem('authUser');
          }
        } catch (error) {
          console.error('Token verification failed:', error);
          // Clear auth state for any error except rate limiting
          if (error.response?.status !== 429) {
            console.log('Clearing invalid auth state due to error:', error.response?.status);
            setToken(null);
            setUser(null);
            localStorage.removeItem('authToken');
            localStorage.removeItem('authUser');
          }
        }
      }
      setLoading(false);
    };

    // Only run once on mount
    if (loading) {
      initializeAuth();
    }
  }, [loading]);

  const login = async (username, password) => {
    try {
      // Prevent multiple simultaneous login attempts
      if (loading) return { success: false, error: 'Login already in progress' };

      setLoading(true);
      const response = await apiService.post('/auth/login', { username, password });

      if (response.success) {
        const { token: newToken, user: newUser } = response.data;
        
        setToken(newToken);
        setUser(newUser);
        
        // Save to localStorage
        localStorage.setItem('authToken', newToken);
        localStorage.setItem('authUser', JSON.stringify(newUser));
        
        return { success: true };
      } else {
        return { success: false, error: response.error };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};