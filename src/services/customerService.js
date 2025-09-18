// src/services/customerService.js
import { apiService } from "./api";

export const customerService = {
  // Get all customers with pagination
  getAllCustomers: async (limit = 20, startAfter = null) => {
    try {
      const params = { limit };
      if (startAfter) {
        params.startAfter = startAfter;
      }

      const response = await apiService.get("/customers", params);
      return response;
    } catch (error) {
      console.error("Error fetching customers:", error);
      throw error;
    }
  },

  // Get customer by ID
  getCustomerById: async (customerId) => {
    try {
      const response = await apiService.get(`/customers/${customerId}`);
      return response;
    } catch (error) {
      console.error("Error fetching customer:", error);
      throw error;
    }
  },

  // Create new customer
  createCustomer: async (customerData) => {
    try {
      const response = await apiService.post("/customers", customerData);
      return response;
    } catch (error) {
      console.error("Error creating customer:", error);
      throw error;
    }
  },

  // Update customer
  updateCustomer: async (customerId, customerData) => {
    try {
      const response = await apiService.put(
        `/customers/${customerId}`,
        customerData
      );
      return response;
    } catch (error) {
      console.error("Error updating customer:", error);
      throw error;
    }
  },

  // Partially update customer
  patchCustomer: async (customerId, customerData) => {
    try {
      const response = await apiService.patch(
        `/customers/${customerId}`,
        customerData
      );
      return response;
    } catch (error) {
      console.error("Error patching customer:", error);
      throw error;
    }
  },

  // Delete customer
  deleteCustomer: async (customerId) => {
    try {
      const response = await apiService.delete(`/customers/${customerId}`);
      return response;
    } catch (error) {
      console.error("Error deleting customer:", error);
      throw error;
    }
  },

  // Search customers
  searchCustomers: async (searchQuery) => {
    try {
      const response = await apiService.get("/customers/search", {
        q: searchQuery,
      });
      return response;
    } catch (error) {
      console.error("Error searching customers:", error);
      throw error;
    }
  },

  // Get customer statistics
  getCustomerStats: async () => {
    try {
      const response = await apiService.get("/customers/stats");
      return response;
    } catch (error) {
      console.error("Error fetching customer stats:", error);
      throw error;
    }
  },

  // Send welcome email to customer
  sendWelcomeEmail: async (customerId) => {
    try {
      const response = await apiService.post(`/emails/welcome/${customerId}`);
      return response;
    } catch (error) {
      console.error("Error sending welcome email:", error);
      throw error;
    }
  },

  // Validate customer data before sending to API
  validateCustomerData: (customerData) => {
    const errors = {};

    // Required fields
    if (!customerData.name || customerData.name.trim() === "") {
      errors.name = "Name is required";
    }

    if (!customerData.email || customerData.email.trim() === "") {
      errors.email = "Email is required";
    } else {
      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(customerData.email)) {
        errors.email = "Invalid email format";
      }
    }

    // Optional field validation
    if (customerData.phone && customerData.phone.trim() !== "") {
      const phoneRegex = /^[+]?[1-9][\d]{0,15}$/;
      if (!phoneRegex.test(customerData.phone.replace(/[\s\-()]/g, ""))) {
        errors.phone = "Invalid phone number format";
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  // Format customer data for display
  formatCustomerForDisplay: (customer) => {
    return {
      ...customer,
      formattedCreatedAt: customer.createdAt
        ? new Date(customer.createdAt).toLocaleDateString()
        : "",
      formattedUpdatedAt: customer.updatedAt
        ? new Date(customer.updatedAt).toLocaleDateString()
        : "",
      displayName: customer.name || "Unnamed Customer",
      displayEmail: customer.email || "No email provided",
      displayPhone: customer.phone || "No phone provided",
      displayCompany: customer.company || "No company",
      displayAddress: customer.address || "No address provided",
    };
  },
};
