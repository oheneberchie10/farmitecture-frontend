// src/pages/InvoicesPage.js - Updated for UI Consistency with Inventory
import React, { useState, useEffect, useCallback } from "react";
import { invoicesService } from "../services/invoicesService";
import InvoiceForm from "../components/invoices/InvoiceForm";
import InvoicePreview from "../components/invoices/InvoicePreview";
import EmailInvoiceModal from "../components/invoices/EmailInvoiceModal";
import { StatCard, Button } from "../components/ui";
import "./InvoicesPage.css";

const InvoicesPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  // Modal states
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFromFilter, setDateFromFilter] = useState("");
  const [dateToFilter, setDateToFilter] = useState("");

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const filters = {};
      if (statusFilter !== "all") filters.status = statusFilter;
      if (searchQuery) filters.customer = searchQuery;
      if (dateFromFilter) filters.dateFrom = dateFromFilter;
      if (dateToFilter) filters.dateTo = dateToFilter;

      const response = await invoicesService.getAllInvoices(100, filters);

      if (response.success) {
        setInvoices(response.data || []);
      } else {
        setError("Failed to fetch invoices");
      }
    } catch (err) {
      setError(`Error: ${err.message}`);
      console.error("Fetch invoices error:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, dateFromFilter, dateToFilter]);

  const fetchStats = async () => {
    try {
      const response = await invoicesService.getInvoiceStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (err) {
      console.error("Fetch stats error:", err);
    }
  };

  const handleCreateInvoice = () => {
    setSelectedInvoice(null);
    setShowInvoiceForm(true);
  };

  const handleInvoiceSaved = () => {
    setShowInvoiceForm(false);
    setSelectedInvoice(null);
    fetchInvoices();
    fetchStats();
  };

  const handleInvoiceFormCancel = () => {
    setShowInvoiceForm(false);
    setSelectedInvoice(null);
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setShowPreview(true);
  };

  const handleProcessInvoice = async (invoiceId) => {
    if (
      window.confirm(
        `Are you sure you want to process this invoice? This will change status to CONFIRMED (stock will be deducted when marked as PAID).`
      )
    ) {
      try {
        const response = await invoicesService.processInvoice(invoiceId);
        if (response.success) {
          alert(`Invoice processed successfully! Status changed to CONFIRMED.

Note: Stock will be automatically deducted when you mark this invoice as PAID.`);
          fetchInvoices();
          fetchStats();
        } else {
          alert(`Failed to process invoice: ${response.error}`);
        }
      } catch (err) {
        alert(`Error processing invoice: ${err.message}`);
      }
    }
  };

  const handleSendEmail = (invoice) => {
    console.log("Send email clicked for invoice:", invoice);
    setSelectedInvoice(invoice);
    setShowEmailModal(true);
    console.log("Email modal should be opening...");
  };

  const handleEmailSent = () => {
    setShowEmailModal(false);
    setSelectedInvoice(null);
    fetchInvoices();
  };

  const handleDeleteInvoice = async (invoiceId, invoiceNumber) => {
    if (
      window.confirm(
        `Are you sure you want to delete invoice ${invoiceNumber}?`
      )
    ) {
      try {
        const response = await invoicesService.deleteInvoice(invoiceId);
        if (response.success) {
          alert("Invoice deleted successfully!");
          fetchInvoices();
          fetchStats();
        } else {
          alert(`Failed to delete invoice: ${response.error}`);
        }
      } catch (err) {
        alert(`Error deleting invoice: ${err.message}`);
      }
    }
  };

  // Enhanced status update with stock deduction feedback
  const handleStatusUpdate = async (invoiceId, newStatus) => {
    try {
      const currentInvoice = invoices.find((inv) => inv.id === invoiceId);
      const previousStatus = currentInvoice?.status || "unknown";

      // Special confirmation for marking as PAID
      if (newStatus === "paid" && previousStatus !== "paid") {
        const confirmPayment = window.confirm(
          `Mark Invoice as PAID?

This will:
- Update invoice status to PAID
- Automatically deduct stock from materials/products
- Include in revenue calculations

Warning: Stock deduction cannot be undone automatically.

Continue?`
        );

        if (!confirmPayment) {
          return; // User cancelled
        }
      }

      console.log(`Updating invoice status: ${previousStatus} → ${newStatus}`);

      const response = await invoicesService.updateInvoiceStatus(
        invoiceId,
        newStatus
      );

      if (response.success) {
        // Enhanced feedback for PAID status
        if (newStatus === "paid") {
          const stockInfo = response.stockDeduction;

          if (stockInfo && stockInfo.performed) {
            // Stock was deducted
            const updatesText =
              stockInfo.updates
                ?.map(
                  (update) =>
                    `• ${update.name}: ${update.previousStock} → ${
                      update.newStock
                    } ${
                      update.type === "material" ? "(material)" : "(product)"
                    }`
                )
                .join("\n") || "";

            alert(
              `SUCCESS! Invoice marked as PAID

Payment recorded
Stock automatically deducted:
${updatesText}

Your inventory has been updated to reflect the sale.`
            );
          } else if (stockInfo && stockInfo.message) {
            alert(
              `Invoice marked as PAID

Info: ${stockInfo.message}`
            );
          } else {
            alert(`Invoice marked as PAID successfully!`);
          }
        } else {
          // Regular status update
          alert(`Invoice status updated to ${newStatus.toUpperCase()}`);
        }

        fetchInvoices();
        fetchStats();
      } else {
        alert(`Failed to update status: ${response.error}`);
      }
    } catch (err) {
      console.error("Status update error:", err);
      alert(`Error updating status: ${err.message}`);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setDateFromFilter("");
    setDateToFilter("");
  };

  useEffect(() => {
    fetchInvoices();
    fetchStats();
  }, [fetchInvoices, statusFilter, searchQuery, dateFromFilter, dateToFilter]);

  if (loading) {
    return (
      <div className="invoices-page">
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Loading invoices...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="invoices-page">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={fetchInvoices} className="retry-btn">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const filteredInvoices = invoices.map((invoice) =>
    invoicesService.formatInvoiceForDisplay(invoice)
  );

  return (
    <div className="invoices-page">
      {/* Header */}
      <div className="page-header">
        <div className="header-content">
          <h1>Invoices</h1>
          <p>Create, manage, and track customer invoices</p>
          <div className="stock-info">
            <strong>Note:</strong> Stock automatically deducts when invoices are
            marked as PAID
          </div>
        </div>
        <div className="header-actions">
          <Button onClick={handleCreateInvoice} variant="primary">
            Create Invoice
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="invoice-stats grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <StatCard
            number={stats.totalInvoices}
            label="Total Invoices"
            variant="primary"
          />
          <StatCard
            number={`GH₵${stats.totalRevenue.toLocaleString()}`}
            label="Paid Revenue"
            variant="success"
          />
          <StatCard
            number={stats.pendingInvoices}
            label="Pending Invoices"
            variant="warning"
          />
          <StatCard
            number={`GH₵${stats.thisMonthRevenue.toLocaleString()}`}
            label="This Month (Paid)"
            variant="info"
          />
        </div>
      )}

      {/* Filters */}
      <div className="filters-section">
        <form className="search-form">
          <input
            type="text"
            placeholder="Search by customer name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button type="button" className="search-btn">
            Search
          </button>
        </form>

        <div className="filter-controls">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="confirmed">Confirmed</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <input
            type="date"
            value={dateFromFilter}
            onChange={(e) => setDateFromFilter(e.target.value)}
            className="filter-select"
            title="From Date"
          />

          <input
            type="date"
            value={dateToFilter}
            onChange={(e) => setDateToFilter(e.target.value)}
            className="filter-select"
            title="To Date"
          />

          <button onClick={clearFilters} className="clear-filters-btn">
            Clear Filters
          </button>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="invoices-table-container">
        {filteredInvoices.length === 0 ? (
          <div className="no-invoices">
            <h3>No invoices found</h3>
            <p>
              {searchQuery ||
              statusFilter !== "all" ||
              dateFromFilter ||
              dateToFilter
                ? "No invoices match your current filters."
                : "Start by creating your first invoice!"}
            </p>
          </div>
        ) : (
          <table className="invoices-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.map((invoice) => (
                <tr key={invoice.id} className="invoice-row">
                  <td className="invoice-info">
                    <div className="invoice-number">
                      {invoice.invoiceNumber}
                    </div>
                    {invoice.stockDeducted && (
                      <div
                        className="stock-indicator"
                        title="Stock has been deducted"
                      >
                        Stock deducted
                      </div>
                    )}
                  </td>

                  <td className="invoice-date">
                    {invoice.formattedInvoiceDate}
                  </td>

                  <td className="customer-info">
                    <div className="customer-name">
                      {invoice.customer.name}
                    </div>
                    <div className="customer-email">
                      {invoice.customer.email}
                    </div>
                  </td>

                  <td className="items-count">
                    {invoice.items.length} item
                    {invoice.items.length !== 1 ? "s" : ""}
                  </td>

                  <td className="amount-value">
                    GH₵{invoice.grandTotal.toLocaleString()}
                  </td>

                  <td className={`status ${invoice.status}`}>
                    <span className="status-badge">
                      {invoice.status.toUpperCase()}
                    </span>
                  </td>

                  <td className="actions">
                    <button
                      className="action-btn view"
                      title="View Invoice"
                      onClick={() => handleViewInvoice(invoice)}
                    >
                      View
                    </button>

                    {invoice.status === "draft" && (
                      <button
                        className="action-btn process"
                        title="Process Invoice (Confirm)"
                        onClick={() => handleProcessInvoice(invoice.id)}
                      >
                        Process
                      </button>
                    )}

                    {(invoice.status === "confirmed" ||
                      invoice.status === "sent") && (
                      <button
                        className="action-btn email"
                        title="Send Email"
                        onClick={() => handleSendEmail(invoice)}
                      >
                        Email
                      </button>
                    )}

                    {invoice.status !== "paid" && (
                      <select
                        value={invoice.status}
                        onChange={(e) =>
                          handleStatusUpdate(invoice.id, e.target.value)
                        }
                        className="status-select"
                        title="Change invoice status - Marking as PAID will automatically deduct stock"
                      >
                        <option value="draft">Draft</option>
                        <option value="sent">Sent</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="paid">
                          Mark as PAID (deduct stock)
                        </option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    )}

                    {invoice.status === "paid" && (
                      <span
                        className="paid-indicator"
                        title="Invoice is paid - stock was deducted"
                      >
                        PAID
                      </span>
                    )}

                    <button
                      className="action-btn delete"
                      title="Delete Invoice"
                      onClick={() =>
                        handleDeleteInvoice(invoice.id, invoice.invoiceNumber)
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Summary Footer */}
      {filteredInvoices.length > 0 && (
        <div className="summary-footer">
          <div className="summary-content">
            <div className="summary-item">
              <strong>Total Invoices:</strong> {filteredInvoices.length}
            </div>
            <div className="summary-item">
              <strong>Total Value:</strong> GH₵
              {filteredInvoices
                .reduce((sum, inv) => sum + inv.grandTotal, 0)
                .toFixed(2)}
            </div>
            <div className="summary-item">
              <strong>Paid Value:</strong> GH₵
              {filteredInvoices
                .filter((inv) => inv.status === "paid")
                .reduce((sum, inv) => sum + inv.grandTotal, 0)
                .toFixed(2)}
            </div>
            <div className="summary-item">
              <strong>Pending Value:</strong> GH₵
              {filteredInvoices
                .filter(
                  (inv) =>
                    inv.status === "draft" ||
                    inv.status === "sent" ||
                    inv.status === "confirmed"
                )
                .reduce((sum, inv) => sum + inv.grandTotal, 0)
                .toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <InvoiceForm
        isOpen={showInvoiceForm}
        onSave={handleInvoiceSaved}
        onCancel={handleInvoiceFormCancel}
      />

      <InvoicePreview
        invoice={selectedInvoice}
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
      />

      <EmailInvoiceModal
        invoice={selectedInvoice}
        isOpen={showEmailModal}
        onSend={handleEmailSent}
        onCancel={() => setShowEmailModal(false)}
      />
    </div>
  );
};

export default InvoicesPage;
