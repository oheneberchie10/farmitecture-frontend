// src/services/invoicesService.js - WITH AUTO-EMAIL FEATURE
import { apiService } from "./api";

const invoicesService = {
  // Create new invoice WITH AUTO-EMAIL OPTION
  async createInvoice(invoiceData, options = { autoSendEmail: true }) {
    try {
      const data = await apiService.post("/invoices", {
        ...invoiceData,
        autoSendEmail: options.autoSendEmail, // Pass the option to backend
      });

      if (data.success && options.autoSendEmail) {
        console.log("✅ Invoice created and email sent automatically!");
      }

      return data;
    } catch (error) {
      console.error("Error creating invoice:", error);
      throw new Error(`Failed to create invoice: ${error.message}`);
    }
  },

  // SIMPLIFIED: Send invoice email (direct approach)
  async sendInvoiceByEmail(invoiceId, emailOptions = {}) {
    try {
      console.log(`📧 Sending invoice ${invoiceId} by email...`);

      const data = await apiService.post(`/emails/invoice/${invoiceId}`, emailOptions);

      if (data.success) {
        console.log("✅ Invoice email sent successfully:", data);
      } else {
        console.error("❌ Failed to send invoice email:", data.error);
      }

      return data;
    } catch (error) {
      console.error("Error sending invoice email:", error);
      throw new Error(`Failed to send invoice email: ${error.message}`);
    }
  },

  // Get all invoices with filters
  async getAllInvoices(limit = 100, filters = {}) {
    try {
      const params = {
        limit,
        ...filters
      };

      const data = await apiService.get("/invoices", params);

      if (data.success && Array.isArray(data.data)) {
        data.data = data.data
          .map((invoice) => this.safelyProcessInvoiceData(invoice))
          .filter((invoice) => invoice !== null);
      }

      return data;
    } catch (error) {
      console.error("Error fetching invoices:", error);
      throw new Error(`Failed to fetch invoices: ${error.message}`);
    }
  },

  // Get invoice by ID
  async getInvoiceById(invoiceId) {
    try {
      const data = await apiService.get(`/invoices/${invoiceId}`);
      return data;
    } catch (error) {
      console.error("Error fetching invoice:", error);
      throw new Error(`Failed to fetch invoice: ${error.message}`);
    }
  },

  // Update invoice
  async updateInvoice(invoiceId, invoiceData) {
    try {
      const data = await apiService.put(`/invoices/${invoiceId}`, invoiceData);
      return data;
    } catch (error) {
      console.error("Error updating invoice:", error);
      throw new Error(`Failed to update invoice: ${error.message}`);
    }
  },

  // Process invoice (deduct stock from materials)
  async processInvoice(invoiceId) {
    try {
      const data = await apiService.post(`/invoices/${invoiceId}/process`);
      return data;
    } catch (error) {
      console.error("Error processing invoice:", error);
      throw new Error(`Failed to process invoice: ${error.message}`);
    }
  },

  // Send payment reminder
  async sendPaymentReminder(invoiceId) {
    try {
      const data = await apiService.post(`/emails/payment-reminder/${invoiceId}`);
      return data;
    } catch (error) {
      console.error("Error sending payment reminder:", error);
      throw new Error(`Failed to send payment reminder: ${error.message}`);
    }
  },

  // Update invoice status (with stock deduction support)
  async updateInvoiceStatus(invoiceId, status) {
    try {
      console.log(`🔄 Updating invoice ${invoiceId} status to ${status}`);

      const data = await apiService.patch(`/invoices/${invoiceId}/status`, { status });

      // Log stock deduction info if available
      if (data.success && data.stockDeduction) {
        console.log(`📦 Stock deduction info:`, data.stockDeduction);
      }

      return data;
    } catch (error) {
      console.error("Error updating invoice status:", error);
      throw new Error(`Failed to update invoice status: ${error.message}`);
    }
  },

  // Delete invoice
  async deleteInvoice(invoiceId) {
    try {
      const data = await apiService.delete(`/invoices/${invoiceId}`);
      return data;
    } catch (error) {
      console.error("Error deleting invoice:", error);
      throw new Error(`Failed to delete invoice: ${error.message}`);
    }
  },

  // Get invoice statistics
  async getInvoiceStats() {
    try {
      const data = await apiService.get("/invoices/stats");
      return data;
    } catch (error) {
      console.error("Error fetching invoice stats:", error);
      throw new Error(`Failed to fetch invoice stats: ${error.message}`);
    }
  },

  // Get email logs
  async getEmailLogs(limit = 50) {
    try {
      const data = await apiService.get("/emails/logs", { limit });
      return data;
    } catch (error) {
      console.error("Error fetching email logs:", error);
      throw new Error(`Failed to fetch email logs: ${error.message}`);
    }
  },

  // Send test email
  async sendTestEmail(to, subject, message) {
    try {
      const data = await apiService.post("/emails/test", { to, subject, message });
      return data;
    } catch (error) {
      console.error("Error sending test email:", error);
      throw new Error(`Failed to send test email: ${error.message}`);
    }
  },

  // Helper: Safely process invoice data
  safelyProcessInvoiceData(invoice) {
    if (!invoice) return null;

    const processedInvoice = {
      id: invoice.id || "",
      invoiceNumber: invoice.invoiceNumber || "UNKNOWN",
      status: invoice.status || "draft",
      grandTotal: Number(invoice.grandTotal || invoice.total || 0),
      items: Array.isArray(invoice.items) ? invoice.items : [],
      customer: invoice.customer || {
        id: invoice.customerId || "",
        name: "Unknown Customer",
        email: "",
      },
      invoiceDate: invoice.invoiceDate || invoice.createdAt || new Date(),
      dueDate: invoice.dueDate || null,
      createdAt: invoice.createdAt || new Date(),
      paymentInfo: invoice.paymentInfo || {
        accountName: "Farmitecture Ghana",
        bankName: "N/A",
        accountNumber: "N/A",
        branch: "N/A",
      },
      notes: invoice.notes || "",
      ...invoice,
    };

    return processedInvoice;
  },

  // Helper: Format invoice for display
  formatInvoiceForDisplay(invoice) {
    const safeInvoice = this.safelyProcessInvoiceData(invoice);
    if (!safeInvoice) return null;

    const statusColors = {
      draft: "#6c757d",
      sent: "#17a2b8",
      confirmed: "#ffc107",
      paid: "#28a745",
      cancelled: "#dc3545",
    };

    const statusIcons = {
      draft: "📝",
      sent: "📤",
      confirmed: "✅",
      paid: "💰",
      cancelled: "❌",
    };

    return {
      ...safeInvoice,
      formattedInvoiceDate: new Date(
        safeInvoice.invoiceDate
      ).toLocaleDateString(),
      formattedDueDate: safeInvoice.dueDate
        ? new Date(safeInvoice.dueDate).toLocaleDateString()
        : "",
      formattedGrandTotal: `GHS ${safeInvoice.grandTotal.toFixed(2)}`,
      statusColor: statusColors[safeInvoice.status] || "#6c757d",
      statusIcon: statusIcons[safeInvoice.status] || "📄",
    };
  },

  // Helper: Validate invoice data
  validateInvoiceData(invoiceData) {
    const errors = [];

    if (!invoiceData) {
      errors.push("Invoice data is required");
      return errors;
    }

    if (!invoiceData.customerId) {
      errors.push("Customer is required");
    }

    if (
      !invoiceData.items ||
      !Array.isArray(invoiceData.items) ||
      invoiceData.items.length === 0
    ) {
      errors.push("At least one item is required");
    } else {
      invoiceData.items.forEach((item, index) => {
        if (!item) {
          errors.push(`Item ${index + 1}: Item data is missing`);
          return;
        }

        if (!item.productId) {
          errors.push(`Item ${index + 1}: Product is required`);
        }
        if (!item.quantity || Number(item.quantity) <= 0) {
          errors.push(`Item ${index + 1}: Valid quantity is required`);
        }
        if (
          item.unitPrice === undefined ||
          item.unitPrice === null ||
          Number(item.unitPrice) < 0
        ) {
          errors.push(`Item ${index + 1}: Valid unit price is required`);
        }
      });
    }

    return errors;
  },

  // Helper: Calculate invoice totals
  calculateInvoiceTotals(items, discountAmount = 0, taxRate = 0) {
    if (!Array.isArray(items)) {
      console.warn("Items is not an array:", items);
      items = [];
    }

    const subtotal = items.reduce((sum, item) => {
      const quantity = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      return sum + quantity * unitPrice;
    }, 0);

    const discountTotal = Number(discountAmount) || 0;
    const taxRateNum = Number(taxRate) || 0;
    const taxAmount = (subtotal - discountTotal) * (taxRateNum / 100);
    const grandTotal = subtotal - discountTotal + taxAmount;

    return {
      subtotal: parseFloat(subtotal.toFixed(2)),
      discountAmount: parseFloat(discountTotal.toFixed(2)),
      taxAmount: parseFloat(taxAmount.toFixed(2)),
      grandTotal: parseFloat(grandTotal.toFixed(2)),
    };
  },
};

export { invoicesService };
