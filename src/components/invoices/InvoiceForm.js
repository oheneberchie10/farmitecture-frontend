// src/components/invoices/InvoiceForm.js - WITH AUTO-EMAIL OPTION
import React, { useState, useEffect } from "react";
import { invoicesService } from "../../services/invoicesService";
import { apiService } from "../../services/api";
import "./InvoiceForm.css";

const InvoiceForm = ({ isOpen, onSave, onCancel, invoice = null }) => {
  const [formData, setFormData] = useState({
    customerId: "",
    items: [
      {
        productId: "",
        productName: "",
        productSku: "",
        quantity: 1,
        unitPrice: 0,
        lineTotal: 0,
      },
    ],
    invoiceDate: new Date().toISOString().split("T")[0],
    dueDate: "",
    notes: "",
    paymentInfo: {
      accountName: "Farmitecture Ghana",
      bankName: "Fidelity Bank",
      accountNumber: "1234567890",
      branch: "Accra Main",
    },
  });

  // NEW: Auto-email option
  const [autoSendEmail, setAutoSendEmail] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productError, setProductError] = useState(null);

  // Load customers and products when form opens
  useEffect(() => {
    if (isOpen) {
      loadCustomers();
      loadProducts();

      if (invoice) {
        // Edit mode - populate form with existing invoice data
        setFormData({
          ...invoice,
          invoiceDate: new Date(invoice.invoiceDate)
            .toISOString()
            .split("T")[0],
          dueDate: invoice.dueDate
            ? new Date(invoice.dueDate).toISOString().split("T")[0]
            : "",
        });
        // Don't auto-send email for edits
        setAutoSendEmail(false);
      } else {
        // New invoice - reset form
        setFormData({
          customerId: "",
          items: [
            {
              productId: "",
              productName: "",
              productSku: "",
              quantity: 1,
              unitPrice: 0,
              lineTotal: 0,
            },
          ],
          invoiceDate: new Date().toISOString().split("T")[0],
          dueDate: "",
          notes: "",
          paymentInfo: {
            accountName: "Farmitecture Ghana",
            bankName: "Fidelity Bank",
            accountNumber: "1234567890",
            branch: "Accra Main",
          },
        });
        // Auto-send email for new invoices
        setAutoSendEmail(true);
      }
      setErrors({});
    }
  }, [isOpen, invoice]);

  const loadCustomers = async () => {
    try {
      const data = await apiService.get("/customers");
      if (data.success) {
        setCustomers(data.data || []);
      } else {
        throw new Error("Failed to load customers from API");
      }
    } catch (error) {
      console.error("Failed to load customers:", error);
      // Mock data for testing if API fails
      setCustomers([
        {
          id: "1",
          name: "John Doe",
          email: "john@example.com",
          phone: "+233123456789",
        },
        {
          id: "2",
          name: "Jane Smith",
          email: "jane@example.com",
          phone: "+233987654321",
        },
        {
          id: "3",
          name: "Kwame Asante",
          email: "kwame@farmitecture.com",
          phone: "+233555123456",
        },
      ]);
    }
  };

  const loadProducts = async () => {
    setLoadingProducts(true);
    setProductError(null);

    try {
      console.log("🔍 Loading products from Firebase database...");

      const data = await apiService.get("/inventory", { limit: 100 });

      if (data.success && data.data && data.data.length > 0) {
        const sellableProducts = data.data
            .filter((item) => {
              const isActive = item.status === "active" || !item.status;
              const hasPrice = (item.price || 0) > 0;
              const hasName = item.name && item.name.trim();
              const hasSku = item.sku && item.sku.trim();
              return isActive && hasPrice && hasName && hasSku;
            })
            .map((item) => ({
              id: item.id,
              name: item.name,
              sku: item.sku,
              price: item.price || 0,
              description: item.description || "",
              stockQuantity: item.stockQuantity || 0,
              category: item.category || "General",
              unit: item.unit || "pcs",
              cost: item.cost || 0,
              materials: item.materials || [],
            }));

          setProducts(sellableProducts);
          console.log(
            "✅ Loaded",
            sellableProducts.length,
            "sellable products"
          );

          if (sellableProducts.length === 0) {
            setProductError("Products found but none are sellable");
          }

          setLoadingProducts(false);
          return;
        }

      console.log('📭 Your Firebase "products" collection is empty');
      setProducts([]);
    } catch (error) {
      console.error("❌ Failed to load from Firebase database:", error);
      setProductError(`Firebase Error: ${error.message}`);
      setProducts([]);
    }

    setLoadingProducts(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handlePaymentInfoChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      paymentInfo: {
        ...prev.paymentInfo,
        [name]: value,
      },
    }));
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items];
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: value,
    };

    if (field === "productId") {
      const selectedProduct = products.find((p) => p.id === value);
      if (selectedProduct) {
        updatedItems[index] = {
          ...updatedItems[index],
          productName: selectedProduct.name,
          productSku: selectedProduct.sku,
          unitPrice: selectedProduct.price,
          lineTotal: updatedItems[index].quantity * selectedProduct.price,
        };
      }
    }

    if (field === "quantity" || field === "unitPrice") {
      const quantity =
        field === "quantity"
          ? parseFloat(value) || 0
          : updatedItems[index].quantity;
      const unitPrice =
        field === "unitPrice"
          ? parseFloat(value) || 0
          : updatedItems[index].unitPrice;
      updatedItems[index].lineTotal = quantity * unitPrice;
    }

    setFormData((prev) => ({
      ...prev,
      items: updatedItems,
    }));
  };

  const addItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: "",
          productName: "",
          productSku: "",
          quantity: 1,
          unitPrice: 0,
          lineTotal: 0,
        },
      ],
    }));
  };

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData((prev) => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index),
      }));
    }
  };

  const calculateTotals = () => {
    const subtotal = formData.items.reduce(
      (sum, item) => sum + (item.lineTotal || 0),
      0
    );
    return {
      subtotal: subtotal.toFixed(2),
      grandTotal: subtotal.toFixed(2),
    };
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.customerId) {
      newErrors.customerId = "Customer is required";
    }

    if (!formData.invoiceDate) {
      newErrors.invoiceDate = "Invoice date is required";
    }

    formData.items.forEach((item, index) => {
      if (!item.productId) {
        newErrors[`item_${index}_product`] = `Product is required for item ${
          index + 1
        }`;
      }
      if (!item.quantity || item.quantity <= 0) {
        newErrors[
          `item_${index}_quantity`
        ] = `Valid quantity is required for item ${index + 1}`;
      }
    });

    if (formData.items.length === 0) {
      newErrors.items = "At least one item is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const totals = calculateTotals();
      const invoiceData = {
        ...formData,
        subtotal: parseFloat(totals.subtotal),
        grandTotal: parseFloat(totals.grandTotal),
        customer: customers.find((c) => c.id === formData.customerId),
      };

      let response;
      if (invoice) {
        // Update existing invoice (no auto-email)
        response = await invoicesService.updateInvoice(invoice.id, invoiceData);
        if (response.success) {
          alert(`✅ Invoice updated successfully!`);
          onSave();
        } else {
          setErrors({ submit: response.error || "Failed to update invoice" });
        }
      } else {
        // Create new invoice WITH auto-email option
        response = await invoicesService.createInvoice(invoiceData, {
          autoSendEmail: autoSendEmail,
        });

        if (response.success) {
          const invoiceNumber = response.data.invoiceNumber;

          if (autoSendEmail) {
            if (response.autoEmailSent) {
              alert(
                `✅ SUCCESS! 

📄 Invoice ${invoiceNumber} created successfully!
📧 Email sent automatically to ${response.data.customer.email}

The customer has been notified and received:
• Professional invoice with all details  
• Payment information
• Your contact details

Invoice Status: ${response.data.status.toUpperCase()}`
              );
            } else if (response.emailResult && response.emailResult.skipped) {
              alert(
                `✅ Invoice ${invoiceNumber} created successfully!

⚠️ Email not sent: ${response.emailResult.error}

You can send the invoice manually from the invoices list.`
              );
            } else {
              alert(
                `✅ Invoice ${invoiceNumber} created successfully!

❌ Email failed to send: ${response.emailResult?.error || "Unknown error"}

You can resend the email from the invoices list.`
              );
            }
          } else {
            alert(
              `✅ Invoice ${invoiceNumber} created successfully!

📄 Status: DRAFT (email not sent)
You can send the email manually from the invoices list.`
            );
          }

          onSave();
        } else {
          setErrors({ submit: response.error || "Failed to create invoice" });
        }
      }
    } catch (error) {
      console.error("Save invoice error:", error);
      setErrors({ submit: `Failed to save invoice: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      customerId: "",
      items: [
        {
          productId: "",
          productName: "",
          productSku: "",
          quantity: 1,
          unitPrice: 0,
          lineTotal: 0,
        },
      ],
      invoiceDate: new Date().toISOString().split("T")[0],
      dueDate: "",
      notes: "",
      paymentInfo: {
        accountName: "Farmitecture Ghana",
        bankName: "Fidelity Bank",
        accountNumber: "1234567890",
        branch: "Accra Main",
      },
    });
    setErrors({});
    setAutoSendEmail(true);
    onCancel();
  };

  if (!isOpen) return null;

  const totals = calculateTotals();
  const selectedCustomer = customers.find((c) => c.id === formData.customerId);

  return (
    <div className="modal-overlay">
      <div className="modal-content invoice-form-modal">
        <div className="modal-header">
          <h2>{invoice ? "✏️ Edit Invoice" : "➕ Create New Invoice"}</h2>
          <button className="modal-close" onClick={handleCancel}>
            ✖️
          </button>
        </div>

        <div className="modal-body">
          <form onSubmit={handleSubmit} className="invoice-form">
            {/* NEW: Auto-Email Option (only for new invoices) */}
            {!invoice && (
              <div className="form-section auto-email-section">
                <div className="auto-email-toggle">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={autoSendEmail}
                      onChange={(e) => setAutoSendEmail(e.target.checked)}
                      className="toggle-input"
                    />
                    <span className="toggle-slider"></span>
                    <span className="toggle-text">
                      {autoSendEmail
                        ? "📧 Auto-send email to customer"
                        : "📄 Save as draft only"}
                    </span>
                  </label>
                  <div className="toggle-description">
                    {autoSendEmail ? (
                      <span className="auto-email-on">
                        ✅ Invoice will be emailed automatically after creation
                      </span>
                    ) : (
                      <span className="auto-email-off">
                        💾 Invoice will be saved as draft - you can send email
                        manually later
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Customer Selection */}
            <div className="form-section">
              <h3>👤 Customer Information</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="customerId" className="form-label required">
                    Customer *
                  </label>
                  <select
                    id="customerId"
                    name="customerId"
                    value={formData.customerId}
                    onChange={handleInputChange}
                    className={`form-input ${errors.customerId ? "error" : ""}`}
                    required
                  >
                    <option value="">Select a customer...</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} - {customer.email}
                      </option>
                    ))}
                  </select>
                  {errors.customerId && (
                    <span className="error-message">{errors.customerId}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Selected Customer</label>
                  <div className="customer-summary">
                    {selectedCustomer ? (
                      <>
                        <div className="customer-name">
                          {selectedCustomer.name}
                        </div>
                        <div className="customer-email">
                          📧 {selectedCustomer.email}
                          {autoSendEmail && !invoice && (
                            <span className="email-indicator">
                              {" "}
                              (will receive email)
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="no-customer">No customer selected</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="form-section">
              <h3>📅 Invoice Details</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="invoiceDate" className="form-label required">
                    Invoice Date *
                  </label>
                  <input
                    type="date"
                    id="invoiceDate"
                    name="invoiceDate"
                    value={formData.invoiceDate}
                    onChange={handleInputChange}
                    className={`form-input ${
                      errors.invoiceDate ? "error" : ""
                    }`}
                    required
                  />
                  {errors.invoiceDate && (
                    <span className="error-message">{errors.invoiceDate}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="dueDate" className="form-label">
                    Due Date
                  </label>
                  <input
                    type="date"
                    id="dueDate"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>
              </div>
            </div>

            {/* Invoice Items - Keep existing implementation */}
            <div className="form-section items-section">
              <div className="section-header">
                <h3>🛒 Products & Quantities</h3>
                <button
                  type="button"
                  onClick={addItem}
                  className="add-item-btn"
                >
                  ➕ Add Another Product
                </button>
              </div>

              <div className="items-container">
                {formData.items.map((item, index) => (
                  <div key={index} className="item-card">
                    <div className="item-header">
                      <span className="item-number">Product {index + 1}</span>
                      {formData.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="remove-item-btn"
                          title="Remove this product"
                        >
                          🗑️ Remove
                        </button>
                      )}
                    </div>

                    <div className="item-content">
                      <div className="product-selection">
                        <label className="form-label required">
                          🛍️ Select Product *
                          {loadingProducts && (
                            <span className="loading-text">(Loading...)</span>
                          )}
                          {productError && (
                            <span className="error-text">
                              (Using sample data)
                            </span>
                          )}
                        </label>
                        <select
                          value={item.productId}
                          onChange={(e) =>
                            handleItemChange(index, "productId", e.target.value)
                          }
                          className={`form-input product-select ${
                            errors[`item_${index}_product`] ? "error" : ""
                          }`}
                          required
                          disabled={loadingProducts}
                        >
                          <option value="">
                            {loadingProducts
                              ? "Loading products..."
                              : "Choose a product to sell..."}
                          </option>
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} - {product.sku} (GHS{" "}
                              {product.price?.toFixed(2) || "0.00"})
                              {product.stockQuantity !== undefined &&
                                ` - Stock: ${product.stockQuantity}`}
                            </option>
                          ))}
                        </select>
                        {errors[`item_${index}_product`] && (
                          <span className="error-message">
                            {errors[`item_${index}_product`]}
                          </span>
                        )}

                        {productError && (
                          <div className="debug-info">
                            ⚠️ API Connection Issue: {productError}. Using
                            sample products for testing.
                          </div>
                        )}

                        {products.length === 0 && !loadingProducts && (
                          <div className="debug-info">
                            📝 No products found. Check browser console for
                            details.
                          </div>
                        )}
                      </div>

                      <div className="quantity-price-row">
                        <div className="quantity-group">
                          <label className="form-label required">
                            📦 Quantity *
                          </label>
                          <div className="quantity-input-wrapper">
                            <button
                              type="button"
                              className="quantity-btn minus"
                              onClick={() => {
                                const newQty = Math.max(
                                  1,
                                  (parseInt(item.quantity) || 1) - 1
                                );
                                handleItemChange(index, "quantity", newQty);
                              }}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "quantity",
                                  e.target.value
                                )
                              }
                              className={`form-input quantity-input ${
                                errors[`item_${index}_quantity`] ? "error" : ""
                              }`}
                              required
                            />
                            <button
                              type="button"
                              className="quantity-btn plus"
                              onClick={() => {
                                const newQty =
                                  (parseInt(item.quantity) || 0) + 1;
                                handleItemChange(index, "quantity", newQty);
                              }}
                            >
                              +
                            </button>
                          </div>
                          {errors[`item_${index}_quantity`] && (
                            <span className="error-message">
                              {errors[`item_${index}_quantity`]}
                            </span>
                          )}
                        </div>

                        <div className="price-group">
                          <label className="form-label">
                            💰 Unit Price (GHS)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(e) =>
                              handleItemChange(
                                index,
                                "unitPrice",
                                e.target.value
                              )
                            }
                            className="form-input price-input"
                            placeholder="0.00"
                          />
                        </div>

                        <div className="total-group">
                          <label className="form-label">💵 Line Total</label>
                          <div className="line-total">
                            GHS {(item.lineTotal || 0).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {item.productId && (
                        <div className="product-details">
                          <div className="detail-item">
                            <strong>Product:</strong>{" "}
                            {item.productName || "Loading..."}
                          </div>
                          <div className="detail-item">
                            <strong>SKU:</strong> {item.productSku || "N/A"}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {formData.items.length === 0 && (
                <div className="no-items">
                  <p>
                    No products added yet. Click "Add Another Product" to start.
                  </p>
                </div>
              )}

              {errors.items && (
                <div className="error-message section-error">
                  {errors.items}
                </div>
              )}
            </div>

            {/* Payment Information */}
            <div className="form-section">
              <h3>💳 Payment Information</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="accountName" className="form-label">
                    Account Name
                  </label>
                  <input
                    type="text"
                    id="accountName"
                    name="accountName"
                    value={formData.paymentInfo.accountName}
                    onChange={handlePaymentInfoChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="bankName" className="form-label">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    id="bankName"
                    name="bankName"
                    value={formData.paymentInfo.bankName}
                    onChange={handlePaymentInfoChange}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="accountNumber" className="form-label">
                    Account Number
                  </label>
                  <input
                    type="text"
                    id="accountNumber"
                    name="accountNumber"
                    value={formData.paymentInfo.accountNumber}
                    onChange={handlePaymentInfoChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="branch" className="form-label">
                    Branch
                  </label>
                  <input
                    type="text"
                    id="branch"
                    name="branch"
                    value={formData.paymentInfo.branch}
                    onChange={handlePaymentInfoChange}
                    className="form-input"
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="form-section">
              <h3>📝 Notes</h3>
              <div className="form-group">
                <label htmlFor="notes" className="form-label">
                  Additional Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  className="form-textarea"
                  rows="3"
                  placeholder="Any additional information for this invoice..."
                />
              </div>
            </div>

            {/* Invoice Summary */}
            <div className="form-section invoice-summary">
              <h3>📊 Invoice Total</h3>
              <div className="summary-totals">
                <div className="summary-row total">
                  <span>Total Amount:</span>
                  <span className="total-amount">GHS {totals.grandTotal}</span>
                </div>
                <div className="summary-info">
                  {formData.items.length} product
                  {formData.items.length !== 1 ? "s" : ""} •{" "}
                  {formData.items.reduce(
                    (sum, item) => sum + (parseInt(item.quantity) || 0),
                    0
                  )}{" "}
                  total items
                  {autoSendEmail && !invoice && selectedCustomer && (
                    <div className="email-summary">
                      📧 Will be emailed to: {selectedCustomer.email}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Errors */}
            {errors.submit && (
              <div className="submit-error">❌ {errors.submit}</div>
            )}
          </form>
        </div>

        {/* Form Actions */}
        <div className="modal-footer">
          <button
            type="button"
            onClick={handleCancel}
            className="cancel-btn"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            className="save-btn"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="btn-spinner"></span>
                {invoice
                  ? "Updating..."
                  : autoSendEmail
                  ? "Creating & Sending..."
                  : "Creating..."}
              </>
            ) : (
              `💾 ${invoice ? "Update" : "Create"} Invoice${
                !invoice && autoSendEmail ? " & Send Email" : ""
              }`
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InvoiceForm;
