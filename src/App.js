import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navigation from "./components/common/Navigation";
import LoadingSpinner from "./components/common/LoadingSpinner";
import LoginForm from "./components/auth/LoginForm";
import "./App.css";

// Lazy load components for better performance
const CustomersPage = lazy(() => import("./pages/CustomersPage"));
const InventoryPage = lazy(() => import("./pages/InventoryPage"));
const MaterialsPage = lazy(() => import("./pages/MaterialsPage"));
const ProcurementPage = lazy(() => import("./pages/ProcurementPage"));
const InvoicesPage = lazy(() => import("./pages/InvoicesPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));

// Protected app component that requires authentication
const ProtectedApp = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return (
    <Router>
      <div className="App">
        <Navigation />
        <main className="main-content">
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              <Route path="/" element={<Navigate to="/products" replace />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/products" element={<InventoryPage />} />
              <Route path="/materials" element={<MaterialsPage />} />
              <Route path="/procurement" element={<ProcurementPage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="*" element={<Navigate to="/products" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </Router>
  );
};

function App() {
  return (
    <AuthProvider>
      <ProtectedApp />
    </AuthProvider>
  );
}

export default App;
