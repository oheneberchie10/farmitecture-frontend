// src/components/customers/CustomerForm.js
import React, { useState, useEffect } from "react";
import { customerService } from "../../services/customerService";
import "./CustomerForm.css";

const CustomerForm = ({ customer = null, onSave, onCancel, isOpen }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    company: "",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Populate form when editing existing customer
  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || "",
        email: customer.email || "",
        phone: customer.phone || "",
        address: customer.address || "",
        company: customer.company || "",
        notes: customer.notes || "",
      });
    } else {
      // Reset form for new customer
      setFormData({
        name: "",
        email: "",
        phone: "",
        address: "",
        company: "",
        notes: "",
      });
    }
    setErrors({});
  }, [customer, isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form data
    const validation = customerService.validateCustomerData(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      let response;

      if (customer) {
        // Update existing customer
        response = await customerService.updateCustomer(customer.id, formData);
      } else {
        // Create new customer
        response = await customerService.createCustomer(formData);
      }

      if (response.success) {
        // Show success message
        const action = customer ? "updated" : "created";
        alert(`✅ Customer ${action} successfully!`);

        // Call onSave callback to refresh the list
        if (onSave) {
          onSave(response.data);
        }
      } else {
        setErrors({ submit: response.error || "Failed to save customer" });
      }
    } catch (error) {
      console.error("Save customer error:", error);
      setErrors({
        submit:
          error.response?.data?.error ||
          error.message ||
          "Failed to save customer",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      address: "",
      company: "",
      notes: "",
    });
    setErrors({});
    if (onCancel) {
      onCancel();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{customer ? "✏️ Edit Customer" : "➕ Add New Customer"}</h2>
          <button className="modal-close" onClick={handleCancel}>
            ✖️
          </button>
        </div>

        <form onSubmit={handleSubmit} className="customer-form">
          <div className="form-grid">
            {/* Name - Required */}
            <div className="form-group">
              <label htmlFor="name" className="form-label required">
                Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className={`form-input ${errors.name ? "error" : ""}`}
                placeholder="Enter customer name"
                required
              />
              {errors.name && (
                <span className="error-message">{errors.name}</span>
              )}
            </div>

            {/* Email - Required */}
            <div className="form-group">
              <label htmlFor="email" className="form-label required">
                Email *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`form-input ${errors.email ? "error" : ""}`}
                placeholder="Enter email address"
                required
              />
              {errors.email && (
                <span className="error-message">{errors.email}</span>
              )}
            </div>

            {/* Phone - Optional */}
            <div className="form-group">
              <label htmlFor="phone" className="form-label">
                Phone
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className={`form-input ${errors.phone ? "error" : ""}`}
                placeholder="Enter phone number"
              />
              {errors.phone && (
                <span className="error-message">{errors.phone}</span>
              )}
            </div>

            {/* Company - Optional */}
            <div className="form-group">
              <label htmlFor="company" className="form-label">
                Company
              </label>
              <input
                type="text"
                id="company"
                name="company"
                value={formData.company}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter company name"
              />
            </div>
          </div>

          {/* Address - Full width */}
          <div className="form-group full-width">
            <label htmlFor="address" className="form-label">
              Address
            </label>
            <input
              type="text"
              id="address"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              className="form-input"
              placeholder="Enter full address"
            />
          </div>

          {/* Notes - Full width */}
          <div className="form-group full-width">
            <label htmlFor="notes" className="form-label">
              Notes
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              className="form-textarea"
              placeholder="Add any additional notes about this customer..."
              rows="3"
            />
          </div>

          {/* Submit Error */}
          {errors.submit && (
            <div className="submit-error">❌ {errors.submit}</div>
          )}

          {/* Form Actions */}
          <div className="form-actions">
            <button
              type="button"
              onClick={handleCancel}
              className="cancel-btn"
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="save-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="btn-spinner"></span>
                  {customer ? "Updating..." : "Creating..."}
                </>
              ) : customer ? (
                "💾 Update Customer"
              ) : (
                "✅ Create Customer"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerForm;
