// src/components/common/Navigation.js
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./Navigation.css";

const Navigation = () => {
  const location = useLocation();
  const currentPath = location.pathname;
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  const navItems = [
    {
      id: "products",
      path: "/products",
      label: "Products",
    },
    {
      id: "materials",
      path: "/materials",
      label: "Materials",
    },
    {
      id: "customers",
      path: "/customers",
      label: "Customers",
    },
    {
      id: "invoices",
      path: "/invoices",
      label: "Invoices",
    },
    {
      id: "procurement",
      path: "/procurement",
      label: "Procurement",
    },
  ];

  return (
    <nav className="navigation">
      <div className="nav-header">
        <h2>Farmitecture</h2>
        <p>Manufacturing Management</p>
      </div>

      <div className="nav-items">
        {navItems.map((item) => (
          item.badge ? (
            <div
              key={item.id}
              className={`nav-item disabled`}
            >
              <div className="nav-item-content">
                <div className="nav-item-label">
                  {item.label}
                  <span className="nav-badge">{item.badge}</span>
                </div>
              </div>
            </div>
          ) : (
            <Link
              key={item.id}
              to={item.path}
              className={`nav-item ${currentPath === item.path ? "active" : ""}`}
            >
              <div className="nav-item-content">
                <div className="nav-item-label">{item.label}</div>
              </div>
            </Link>
          )
        ))}
      </div>

      <div className="nav-footer">
        <div className="nav-section-divider">
          <span>Account</span>
        </div>
        <div className="nav-stats">
          <Link
            to="/account"
            className={`nav-account-link ${currentPath === "/account" ? "active" : ""}`}
          >
            <span className="nav-stat-text">{user?.username || 'User'}</span>
          </Link>
          <button
            className="nav-logout-btn"
            onClick={handleLogout}
            title="Logout"
          >
            <span className="nav-stat-text">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
