// src/components/customers/CustomerList.js - Updated to match Products page design
import React, { useState, useEffect } from "react";
import { customerService } from "../../services/customerService";
import CustomerForm from "./CustomerForm";
import { StatCard, Button } from "../../components/ui";
import "./CustomerList.css";

const CustomerList = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isSearching, setIsSearching] = useState(false);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Fetch customers on component mount
  useEffect(() => {
    fetchCustomers();
    fetchStats();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await customerService.getAllCustomers();

      if (response.success) {
        setCustomers(response.data || []);
      } else {
        setError("Failed to fetch customers");
      }
    } catch (err) {
      setError(
        `Error: ${
          err.response?.data?.error ||
          err.message ||
          "Unable to fetch customers"
        }`
      );
      console.error("Fetch customers error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await customerService.getCustomerStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (err) {
      console.error("Fetch stats error:", err);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchCustomers(); // Reset to all customers
      return;
    }

    try {
      setIsSearching(true);
      setError(null);
      const response = await customerService.searchCustomers(searchQuery);

      if (response.success) {
        setCustomers(response.data || []);
      } else {
        setError("Search failed");
      }
    } catch (err) {
      setError(`Search error: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSelectedStatus("all");
    fetchCustomers();
  };

  const sendWelcomeEmail = async (customerId, customerName) => {
    try {
      const response = await customerService.sendWelcomeEmail(customerId);
      if (response.success) {
        alert(`Welcome email sent to ${customerName}!`);
      }
    } catch (err) {
      alert(
        `Failed to send email: ${err.response?.data?.error || err.message}`
      );
    }
  };

  // Form handlers
  const handleAddCustomer = () => {
    setEditingCustomer(null);
    setIsFormOpen(true);
  };

  const handleEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setIsFormOpen(true);
  };

  const handleFormSave = (savedCustomer) => {
    // Refresh the customer list and stats
    fetchCustomers();
    fetchStats();

    // Close the form
    setIsFormOpen(false);
    setEditingCustomer(null);
  };

  const handleFormCancel = () => {
    setIsFormOpen(false);
    setEditingCustomer(null);
  };

  const handleDeleteCustomer = async (customer) => {
    // Confirm deletion
    const isConfirmed = window.confirm(
      `Are you sure you want to delete "${customer.name}"?\n\nThis action cannot be undone.`
    );

    if (!isConfirmed) return;

    try {
      const response = await customerService.deleteCustomer(customer.id);
      if (response.success) {
        alert(`Customer "${customer.name}" deleted successfully!`);

        // Refresh the list and stats
        fetchCustomers();
        fetchStats();
      }
    } catch (err) {
      alert(
        `Failed to delete customer: ${
          err.response?.data?.error || err.message
        }`
      );
    }
  };

  // Calculate additional stats from customer data
  const calculateSummaryStats = () => {
    const filteredCustomers = getFilteredCustomers();
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const thisMonthCustomers = filteredCustomers.filter(customer => {
      const createdAt = new Date(customer.createdAt);
      return createdAt >= thisMonth;
    });

    const lastMonthCustomers = filteredCustomers.filter(customer => {
      const createdAt = new Date(customer.createdAt);
      return createdAt >= lastMonth && createdAt < thisMonth;
    });

    const activeCustomers = filteredCustomers.filter(customer =>
      customer.status === "active" || !customer.status
    );

    const inactiveCustomers = filteredCustomers.filter(customer =>
      customer.status === "inactive"
    );

    return {
      totalCustomers: filteredCustomers.length,
      thisMonthCustomers: thisMonthCustomers.length,
      activeCustomers: activeCustomers.length,
      inactiveCustomers: inactiveCustomers.length,
      growthRate: lastMonthCustomers.length > 0
        ? Math.round(((thisMonthCustomers.length - lastMonthCustomers.length) / lastMonthCustomers.length) * 100)
        : thisMonthCustomers.length > 0 ? 100 : 0
    };
  };

  // Filter customers based on search and status
  const getFilteredCustomers = () => {
    return customers.filter((customer) => {
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          customer.name?.toLowerCase().includes(query) ||
          customer.email?.toLowerCase().includes(query) ||
          customer.company?.toLowerCase().includes(query) ||
          customer.phone?.toLowerCase().includes(query);

        if (!matchesSearch) return false;
      }

      // Status filter
      if (selectedStatus !== "all") {
        const customerStatus = customer.status || "active";
        if (selectedStatus !== customerStatus) return false;
      }

      return true;
    });
  };

  const filteredCustomers = getFilteredCustomers();
  const summaryStats = calculateSummaryStats();

  if (loading) {
    return (
      <div className="customer-list-container">
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Loading customers...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="customer-list-container">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={fetchCustomers} className="retry-btn">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-list-container">
      {/* Header */}
      <div className="customer-list-header">
        <div className="header-content">
          <h1>Customer Management</h1>
          <p>Manage your Farmitecture customers and relationships</p>
        </div>
        <div className="header-actions">
          <Button onClick={handleAddCustomer} variant="primary">
            Add New Customer
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="customer-stats grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
        <StatCard
          number={summaryStats.totalCustomers}
          label="Total Customers"
          variant="primary"
        />
        <StatCard
          number={summaryStats.thisMonthCustomers}
          label="New This Month"
          variant="info"
        />
        <StatCard
          number={summaryStats.activeCustomers}
          label="Active"
          variant="success"
        />
        <StatCard
          number={summaryStats.inactiveCustomers}
          label="Inactive"
          variant="warning"
        />
        <StatCard
          number={`${summaryStats.growthRate}%`}
          label="Growth Rate"
          variant={summaryStats.growthRate > 0 ? "success" : summaryStats.growthRate < 0 ? "error" : "info"}
        />
      </div>

      {/* Search and Filters */}
      <div className="filters-section">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search customers by name, email, company, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button type="submit" disabled={isSearching} className="search-btn">
            {isSearching ? "Searching..." : "Search"}
          </button>
        </form>

        <div className="filter-controls">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button onClick={handleClearSearch} className="clear-filters-btn">
            Clear Filters
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="customers-table-container">
        {filteredCustomers.length === 0 ? (
          <div className="no-customers">
            <h3>No customers found</h3>
            <p>
              {searchQuery || selectedStatus !== "all"
                ? "No customers match your current filters."
                : "Start by adding your first customer!"}
            </p>
          </div>
        ) : (
          <table className="customers-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Company</th>
                <th>Status</th>
                <th>Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => {
                const formattedCustomer = customerService.formatCustomerForDisplay(customer);
                const isActive = customer.status !== "inactive";

                return (
                  <tr key={customer.id} className={`customer-row ${isActive ? "active" : "inactive"}`}>
                    <td className="customer-info">
                      <div className="customer-name">{formattedCustomer.displayName}</div>
                      <div className="customer-id">ID: {customer.id}</div>
                    </td>
                    <td className="contact-info">
                      <div className="customer-email">{formattedCustomer.displayEmail}</div>
                      <div className="customer-phone">{formattedCustomer.displayPhone}</div>
                    </td>
                    <td className="company">
                      {formattedCustomer.displayCompany}
                    </td>
                    <td className={`status ${isActive ? "active" : "inactive"}`}>
                      <span className="status-badge">
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="created-at">
                      {formattedCustomer.formattedCreatedAt}
                    </td>
                    <td className="actions">
                      <button
                        className="action-btn email"
                        title="Send Welcome Email"
                        onClick={() => sendWelcomeEmail(customer.id, customer.name)}
                      >
                        Email
                      </button>
                      <button
                        className="action-btn edit"
                        title="Edit Customer"
                        onClick={() => handleEditCustomer(customer)}
                      >
                        Edit
                      </button>
                      <button
                        className="action-btn delete"
                        title="Delete Customer"
                        onClick={() => handleDeleteCustomer(customer)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>


      {/* Customer Form Modal */}
      <CustomerForm
        customer={editingCustomer}
        isOpen={isFormOpen}
        onSave={handleFormSave}
        onCancel={handleFormCancel}
      />
    </div>
  );
};

export default CustomerList;