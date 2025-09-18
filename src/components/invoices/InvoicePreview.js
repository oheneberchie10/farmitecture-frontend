// src/components/invoices/InvoicePreview.js
import React from "react";
import "./InvoicePreview.css";

const InvoicePreview = ({ invoice, isOpen, onClose }) => {
  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    // In a real app, this would generate a PDF
    alert(
      "📄 PDF generation would be implemented here using libraries like jsPDF or Puppeteer"
    );
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content invoice-preview-modal">
        <div className="modal-header no-print">
          <h2>📄 Invoice Preview</h2>
          <div className="preview-actions">
            <button onClick={handlePrint} className="action-btn print">
              🖨️ Print
            </button>
            <button onClick={handleDownloadPDF} className="action-btn download">
              📄 Download PDF
            </button>
            <button className="modal-close" onClick={onClose}>
              ✖️
            </button>
          </div>
        </div>

        <div className="invoice-document">
          {/* Invoice Header */}
          <div className="invoice-header">
            <div className="company-logo">
              <div className="logo-icon">
                <div className="wheat-icon">🌾</div>
                <div className="building-icon">🏢</div>
                <div className="leaf-icons">
                  <span>🌿</span>
                  <span>🌿</span>
                </div>
              </div>
              <div className="company-name">FARMITECTURE</div>
            </div>
            <div className="invoice-title">INVOICE</div>
          </div>

          {/* Invoice Details Section */}
          <div className="invoice-details-section">
            <div className="invoice-to">
              <div className="section-title">INVOICE TO:</div>
              <div className="customer-details">
                <div className="customer-name">{invoice.customer.name}</div>
                {invoice.customer.poBox && (
                  <div className="customer-address">
                    {invoice.customer.poBox}
                  </div>
                )}
                {invoice.customer.city && (
                  <div className="customer-city">{invoice.customer.city}</div>
                )}
                {invoice.customer.phone && (
                  <div className="customer-phone">
                    Tel: {invoice.customer.phone}
                  </div>
                )}
              </div>
            </div>

            <div className="invoice-meta">
              <div className="meta-row">
                <span className="meta-label">Invoice Date:</span>
                <span className="meta-value">
                  {new Date(invoice.invoiceDate).toLocaleDateString("en-GB")}
                </span>
              </div>
              <div className="meta-row">
                <span className="meta-label">Invoice#</span>
                <span className="meta-value">{invoice.invoiceNumber}</span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="items-table">
            <div className="table-header">
              <div className="col-description">Item Description</div>
              <div className="col-qty">Qty</div>
              <div className="col-price">Price (GHS)</div>
              <div className="col-total">Total (GHS)</div>
            </div>

            {invoice.items.map((item, index) => (
              <div key={index} className="item-group">
                {/* Main Product Row */}
                <div className="table-row product-row">
                  <div className="col-description">
                    <div className="product-name">{item.productName}</div>
                  </div>
                  <div className="col-qty">
                    {item.quantity.toLocaleString()}
                  </div>
                  <div className="col-price">
                    {item.unitPrice.toLocaleString()}
                  </div>
                  <div className="col-total">
                    {item.lineTotal.toLocaleString()}
                  </div>
                </div>

                {/* Package Contents (Materials) */}
                {item.materials && item.materials.length > 0 && (
                  <div className="package-contents">
                    <div className="package-title">Package Contents</div>
                    <div className="materials-list">
                      {item.materials.map((material, matIndex) => (
                        <div key={matIndex} className="material-item">
                          {material.name}:{" "}
                          {material.quantityPer * item.quantity} {material.unit}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Totals Section */}
          <div className="totals-section">
            <div className="totals-row">
              <span className="totals-label">GRAND TOTAL</span>
              <span className="totals-currency">GHS</span>
            </div>
            <div className="grand-total-amount">
              {invoice.grandTotal.toLocaleString()}
            </div>
          </div>

          {/* Footer */}
          <div className="invoice-footer">
            <div className="footer-left">
              <div className="thank-you">THANK YOU</div>
              <div className="contact-info">
                <div className="contact-row">
                  <span className="contact-icon">🌐</span>
                  <span>https://farmitecture.gh.com</span>
                </div>
                <div className="contact-row">
                  <span className="contact-icon">📞</span>
                  <span>+233508947433</span>
                </div>
                <div className="contact-row">
                  <span className="contact-icon">📧</span>
                  <span>farmitecture.ghana@gmail.com</span>
                </div>
              </div>
            </div>

            <div className="footer-right">
              <div className="payment-title">PAYMENT INFORMATION:</div>
              <div className="payment-details">
                <div className="payment-row">
                  <span className="payment-label">Account Name:</span>
                  <span className="payment-value">
                    {invoice.paymentInfo.accountName}
                  </span>
                </div>
                <div className="payment-row">
                  <span className="payment-label">Bank name:</span>
                  <span className="payment-value">
                    {invoice.paymentInfo.bankName}
                  </span>
                </div>
                <div className="payment-row">
                  <span className="payment-label">Account Number:</span>
                  <span className="payment-value">
                    {invoice.paymentInfo.accountNumber}
                  </span>
                </div>
                <div className="payment-row">
                  <span className="payment-label">Branch:</span>
                  <span className="payment-value">
                    {invoice.paymentInfo.branch}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          {invoice.notes && (
            <div className="notes-section">
              <div className="notes-title">Notes:</div>
              <div className="notes-content">{invoice.notes}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvoicePreview;
