// src/components/invoices/EmailInvoiceModal.js
import React, { useState, useEffect } from "react";
import { invoicesService } from "../../services/invoicesService";
import "./EmailInvoiceModal.css";

const EmailInvoiceModal = ({ invoice, isOpen, onSend, onCancel }) => {
  const [emailType, setEmailType] = useState("standard"); // 'standard' or 'custom'
  const [emailData, setEmailData] = useState({
    to: "",
    cc: "",
    subject: "",
    body: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [emailLogs, setEmailLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);

  const generateDefaultEmailBody = (inv) => {
    const overdueDays = inv.dueDate
      ? Math.floor((new Date() - new Date(inv.dueDate)) / (1000 * 60 * 60 * 24))
      : 0;
    const isOverdue = overdueDays > 0;

    return `Dear ${inv.customer.name},

${
  isOverdue
    ? `We hope this message finds you well. We are writing to follow up on invoice ${inv.invoiceNumber}, which is currently ${overdueDays} days overdue.`
    : `Thank you for your business! Please find your invoice details below.`
}

📄 Invoice Details:
• Invoice Number: ${inv.invoiceNumber}
• Date: ${new Date(inv.invoiceDate).toLocaleDateString()}
• Amount: GHS ${inv.grandTotal.toFixed(2)}
• Status: ${inv.status.toUpperCase()}
• Items: ${inv.items.length} item${inv.items.length !== 1 ? "s" : ""}

${inv.items
  .map(
    (item) =>
      `  - ${item.productName} (Qty: ${
        item.quantity
      }) - GHS ${item.lineTotal.toFixed(2)}`
  )
  .join("\n")}

💳 Payment Information:
• Account Name: ${inv.paymentInfo.accountName}
• Bank: ${inv.paymentInfo.bankName}
• Account Number: ${inv.paymentInfo.accountNumber}
• Branch: ${inv.paymentInfo.branch}

${
  isOverdue
    ? `⚠️ Please arrange payment at your earliest convenience to avoid any service interruption. If payment has already been sent, please disregard this notice and contact us for confirmation.`
    : `Please remit payment by the due date. If you have any questions about this invoice, please don't hesitate to contact us.`
}

We appreciate your business and look forward to serving you again.

Best regards,
The Farmitecture Team

---
🌾 Farmitecture Ghana
📧 farmitecture.ghana@gmail.com
📞 +233508947433
🌐 https://farmitecture.gh.com

Note: This email contains your invoice information. Please keep it for your records.`;
  };

  const loadRecentEmailLogs = React.useCallback(async () => {
    if (!invoice) return;

    try {
      const response = await invoicesService.getEmailLogs(10);
      if (response.success) {
        setEmailLogs(
          response.data.filter((log) =>
            log.subject?.includes(invoice.invoiceNumber)
          )
        );
      }
    } catch (error) {
      console.error("Failed to load email logs:", error);
    }
  }, [invoice]);

  useEffect(() => {
    if (isOpen && invoice) {
      setEmailData({
        to: invoice.customer.email || "",
        cc: "",
        subject: `Invoice ${invoice.invoiceNumber} from Farmitecture Ghana`,
        body: generateDefaultEmailBody(invoice),
      });
      setErrors({});
      setEmailType("standard");
      loadRecentEmailLogs();
    }
  }, [isOpen, invoice, loadRecentEmailLogs]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEmailData((prev) => ({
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

  const handleEmailTypeChange = (type) => {
    setEmailType(type);
    if (type === "standard") {
      setEmailData((prev) => ({
        ...prev,
        subject: `Invoice ${invoice.invoiceNumber} from Farmitecture Ghana`,
        body: generateDefaultEmailBody(invoice),
      }));
    }
  };

  const validateEmail = () => {
    const newErrors = {};

    if (!emailData.to.trim()) {
      newErrors.to = "Recipient email is required";
    } else if (!/\S+@\S+\.\S+/.test(emailData.to)) {
      newErrors.to = "Please enter a valid email address";
    }

    if (emailData.cc && !/\S+@\S+\.\S+/.test(emailData.cc)) {
      newErrors.cc = "Please enter a valid CC email address";
    }

    if (!emailData.subject.trim()) {
      newErrors.subject = "Subject is required";
    }

    if (emailType === "custom" && !emailData.body.trim()) {
      newErrors.body = "Message body is required";
    }

    return newErrors;
  };

  const handleSend = async (e) => {
    e.preventDefault();

    const validationErrors = validateEmail();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      let response;

      if (emailType === "standard") {
        // Use your backend email service directly
        response = await invoicesService.sendInvoiceByEmail(invoice.id, {
          recipientOverride:
            emailData.to !== invoice.customer.email ? emailData.to : null,
          ccOverride: emailData.cc || null,
          subjectOverride:
            emailData.subject !==
            `Invoice ${invoice.invoiceNumber} from Farmitecture Ghana`
              ? emailData.subject
              : null,
        });
      } else {
        // Send custom email
        response = await invoicesService.sendCustomInvoiceEmail(
          invoice.id,
          emailData
        );
      }

      if (response.success) {
        alert(
          `✅ Invoice email sent successfully!\n\nRecipient: ${
            emailData.to
          }\nSubject: ${emailData.subject}\nMessage ID: ${
            response.data.messageId || "N/A"
          }`
        );
        await loadRecentEmailLogs(); // Refresh logs
        onSend();
      } else {
        setErrors({ submit: response.error || "Failed to send email" });
      }
    } catch (error) {
      console.error("Send email error:", error);
      setErrors({ submit: `Failed to send email: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!emailData.to) {
      alert("Please enter a recipient email address first");
      return;
    }

    try {
      const response = await invoicesService.sendTestEmail(
        emailData.to,
        "Test Email from Farmitecture",
        "This is a test email to verify your email configuration is working correctly."
      );

      if (response.success) {
        alert("✅ Test email sent successfully!");
      } else {
        alert(`❌ Test email failed: ${response.error}`);
      }
    } catch (error) {
      alert(`❌ Test email error: ${error.message}`);
    }
  };

  const handleCancel = () => {
    setEmailData({ to: "", cc: "", subject: "", body: "" });
    setErrors({});
    setEmailType("standard");
    onCancel();
  };

  if (!isOpen || !invoice) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content email-modal">
        <div className="modal-header">
          <h2>📧 Send Invoice by Email</h2>
          <div className="header-actions">
            <button
              className="test-email-btn"
              onClick={handleSendTestEmail}
              disabled={loading}
              title="Send test email to verify configuration"
            >
              🧪 Test Email
            </button>
            <button
              className="logs-btn"
              onClick={() => setShowLogs(!showLogs)}
              title="View recent email logs"
            >
              📋 Logs ({emailLogs.length})
            </button>
            <button className="modal-close" onClick={handleCancel}>
              ✖️
            </button>
          </div>
        </div>

        {/* Invoice Summary */}
        <div className="invoice-summary">
          <h3>📄 Invoice: {invoice.invoiceNumber}</h3>
          <div className="summary-details">
            <div className="summary-row">
              <span>Customer:</span>
              <span>{invoice.customer.name}</span>
            </div>
            <div className="summary-row">
              <span>Date:</span>
              <span>{new Date(invoice.invoiceDate).toLocaleDateString()}</span>
            </div>
            <div className="summary-row">
              <span>Amount:</span>
              <span>GHS {invoice.grandTotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Status:</span>
              <span className={`status-${invoice.status}`}>
                {invoice.status.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Email Type Selector */}
        <div className="email-type-selector">
          <div className="radio-group">
            <label className="radio-option">
              <input
                type="radio"
                name="emailType"
                value="standard"
                checked={emailType === "standard"}
                onChange={(e) => handleEmailTypeChange(e.target.value)}
              />
              <span>📧 Standard Invoice Email</span>
              <small>Uses professional template with invoice PDF</small>
            </label>
            <label className="radio-option">
              <input
                type="radio"
                name="emailType"
                value="custom"
                checked={emailType === "custom"}
                onChange={(e) => handleEmailTypeChange(e.target.value)}
              />
              <span>✍️ Custom Email</span>
              <small>Send personalized message with invoice details</small>
            </label>
          </div>
        </div>

        {/* Email Logs */}
        {showLogs && emailLogs.length > 0 && (
          <div className="email-logs">
            <h4>📋 Recent Email History</h4>
            <div className="logs-list">
              {emailLogs.map((log, index) => (
                <div key={index} className={`log-item status-${log.status}`}>
                  <div className="log-header">
                    <span className="log-status">
                      {log.status === "sent" ? "✅" : "❌"}
                    </span>
                    <span className="log-date">
                      {new Date(log.timestamp.toDate()).toLocaleString()}
                    </span>
                  </div>
                  <div className="log-details">
                    <div>To: {log.recipient}</div>
                    <div>Subject: {log.subject}</div>
                    {log.error && (
                      <div className="log-error">Error: {log.error}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSend} className="email-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="to" className="form-label required">
                To *
              </label>
              <input
                type="email"
                id="to"
                name="to"
                value={emailData.to}
                onChange={handleInputChange}
                className={`form-input ${errors.to ? "error" : ""}`}
                placeholder="recipient@email.com"
                required
              />
              {errors.to && <span className="error-message">{errors.to}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="cc" className="form-label">
                CC
              </label>
              <input
                type="email"
                id="cc"
                name="cc"
                value={emailData.cc}
                onChange={handleInputChange}
                className={`form-input ${errors.cc ? "error" : ""}`}
                placeholder="cc@email.com (optional)"
              />
              {errors.cc && <span className="error-message">{errors.cc}</span>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="subject" className="form-label required">
              Subject *
            </label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={emailData.subject}
              onChange={handleInputChange}
              className={`form-input ${errors.subject ? "error" : ""}`}
              required
            />
            {errors.subject && (
              <span className="error-message">{errors.subject}</span>
            )}
          </div>

          {emailType === "custom" && (
            <div className="form-group">
              <label htmlFor="body" className="form-label required">
                Custom Message *
              </label>
              <textarea
                id="body"
                name="body"
                value={emailData.body}
                onChange={handleInputChange}
                className={`form-textarea ${errors.body ? "error" : ""}`}
                rows="8"
                placeholder="Enter your custom message here..."
                required
              />
              {errors.body && (
                <span className="error-message">{errors.body}</span>
              )}
            </div>
          )}

          {emailType === "standard" && (
            <div className="email-preview">
              <h4>📋 Standard Email Includes:</h4>
              <ul>
                <li>✅ Professional invoice PDF attachment</li>
                <li>✅ Complete payment information</li>
                <li>✅ Itemized invoice details</li>
                <li>✅ Company contact information</li>
                <li>✅ Branded email template</li>
                {invoice.status === "overdue" && (
                  <li>⚠️ Overdue payment reminder</li>
                )}
              </ul>
            </div>
          )}

          {emailType === "custom" && (
            <div className="email-preview">
              <h4>📋 Custom Email Includes:</h4>
              <ul>
                <li>✅ Your custom message</li>
                <li>✅ Invoice summary details</li>
                <li>✅ Payment information</li>
                <li>✅ Professional formatting</li>
              </ul>
            </div>
          )}

          {/* Submit Errors */}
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
            <button type="submit" className="send-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="btn-spinner"></span>
                  Sending Email...
                </>
              ) : (
                `📧 Send ${
                  emailType === "standard" ? "Invoice" : "Custom Email"
                }`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmailInvoiceModal;
