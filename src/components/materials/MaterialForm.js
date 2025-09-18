// src/components/materials/MaterialForm.js - Updated for UI Consistency
import React, { useState, useEffect } from "react";
import { materialsService } from "../../services/materialsService";

const MaterialForm = ({ material = null, onSave, onCancel, isOpen }) => {
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    cost: "",
    stockQuantity: "",
    lowStockThreshold: "",
    category: "",
    supplier: "",
    unit: "pcs",
  });

  const [loading, setLoading] = useState(false);

  // Populate form when editing existing material
  useEffect(() => {
    if (material) {
      setFormData({
        name: material.name || "",
        code: material.code || "",
        description: material.description || "",
        cost: material.cost?.toString() || "",
        stockQuantity: material.stockQuantity?.toString() || "",
        lowStockThreshold: material.lowStockThreshold?.toString() || "",
        category: material.category || "",
        supplier: material.supplier || "",
        unit: material.unit || "pcs",
      });
    } else {
      // Reset form for new material
      setFormData({
        name: "",
        code: "",
        description: "",
        cost: "",
        stockQuantity: "",
        lowStockThreshold: "",
        category: "",
        supplier: "",
        unit: "pcs",
      });
    }
  }, [material, isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log("Saving material to Firebase...", formData.name);

      // Prepare material data
      const materialData = {
        ...formData,
        cost: parseFloat(formData.cost) || 0,
        stockQuantity: parseInt(formData.stockQuantity) || 0,
        lowStockThreshold: parseInt(formData.lowStockThreshold) || 10,
      };

      let result;
      if (material && material.id) {
        // Update existing material
        console.log("Updating existing material:", material.id);
        result = await materialsService.updateMaterial(
          material.id,
          materialData
        );
      } else {
        // Create new material
        console.log("Creating new material");
        result = await materialsService.createMaterial(materialData);
      }

      if (result.success) {
        const action = material ? "updated" : "created";
        console.log(`Material ${action} successfully!`);
        alert(`Material ${action} successfully!`);

        // Refresh the materials list
        if (window.refreshMaterialsList) {
          console.log("Refreshing materials list...");
          window.refreshMaterialsList();
        }

        if (onSave) {
          onSave();
        }
      } else {
        console.error("Failed to save material:", result.error);
        alert(`Failed to save material: ${result.error}`);
      }
    } catch (error) {
      console.error("Error saving material:", error);
      alert(`Error saving material: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "20px",
      }}
    >
      <div
        style={{
          background: "white",
          borderRadius: "12px",
          boxShadow: "0 10px 25px rgba(0, 0, 0, 0.15)",
          width: "100%",
          maxWidth: "600px",
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            background: "#f7fafc",
          }}
        >
          <h2
            style={{
              margin: 0,
              color: "#2d3748",
              fontSize: "1.5rem",
              fontWeight: "600",
            }}
          >
            {material ? "Edit Material" : "Add New Material"}
          </h2>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.5rem",
              cursor: loading ? "not-allowed" : "pointer",
              color: "#718096",
              padding: "4px",
            }}
          >
            ✖
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          style={{ padding: "24px", overflow: "auto", flex: 1 }}
        >
          <div style={{ marginBottom: "24px" }}>
            <h3
              style={{
                margin: "0 0 16px 0",
                color: "#1f2937",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              Basic Information
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "20px",
              }}
            >
              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Material Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="e.g., 6inch PVC pipe, Epoxy glue"
                  required
                />
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Material Code *
                </label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="e.g., PVC-6IN, EPOXY-001"
                  required
                />
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Category
                </label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="e.g., Pipes, Hardware, Adhesives"
                />
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Unit
                </label>
                <select
                  name="unit"
                  value={formData.unit}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "pointer",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="pcs">Pieces</option>
                  <option value="kg">Kilograms</option>
                  <option value="lbs">Pounds</option>
                  <option value="m">Meters</option>
                  <option value="ft">Feet</option>
                  <option value="liters">Liters</option>
                  <option value="gallons">Gallons</option>
                  <option value="rolls">Rolls</option>
                  <option value="sheets">Sheets</option>
                  <option value="tubes">Tubes</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Unit Cost (GH₵)
                </label>
                <input
                  type="number"
                  name="cost"
                  value={formData.cost}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Current Stock
                </label>
                <input
                  type="number"
                  name="stockQuantity"
                  value={formData.stockQuantity}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="0"
                  min="0"
                />
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Low Stock Threshold
                </label>
                <input
                  type="number"
                  name="lowStockThreshold"
                  value={formData.lowStockThreshold}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="10"
                  min="0"
                />
              </div>

              <div>
                <label
                  style={{
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: "6px",
                    display: "block",
                  }}
                >
                  Supplier
                </label>
                <input
                  type="text"
                  name="supplier"
                  value={formData.supplier}
                  onChange={handleInputChange}
                  disabled={loading}
                  style={{
                    padding: "12px 16px",
                    border: "2px solid #e5e7eb",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    width: "100%",
                    background: loading ? "#f9fafb" : "white",
                    cursor: loading ? "not-allowed" : "text",
                    boxSizing: "border-box",
                  }}
                  placeholder="e.g., Acme Hardware, BuildCorp"
                />
              </div>
            </div>

            <div style={{ marginTop: "20px" }}>
              <label
                style={{
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: "6px",
                  display: "block",
                }}
              >
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                disabled={loading}
                style={{
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "1rem",
                  width: "100%",
                  minHeight: "80px",
                  fontFamily: "inherit",
                  resize: "vertical",
                  background: loading ? "#f9fafb" : "white",
                  cursor: loading ? "not-allowed" : "text",
                  boxSizing: "border-box",
                }}
                placeholder="Describe the material, specifications, usage notes..."
                rows="2"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "flex-end",
              paddingTop: "20px",
              borderTop: "1px solid #e5e7eb",
            }}
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              style={{
                padding: "12px 24px",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
                background: "#f3f4f6",
                color: "#374151",
                opacity: loading ? 0.6 : 1,
                transition: "all 0.2s ease",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "12px 24px",
                border: "none",
                borderRadius: "8px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
                background: loading
                  ? "#a78bfa"
                  : "linear-gradient(135deg, #8b5cf6, #7c3aed)",
                color: "white",
                boxShadow: "0 2px 4px rgba(139, 92, 246, 0.2)",
                opacity: loading ? 0.8 : 1,
                transition: "all 0.2s ease",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              {loading && (
                <div
                  style={{
                    width: "16px",
                    height: "16px",
                    border: "2px solid rgba(255, 255, 255, 0.3)",
                    borderTop: "2px solid white",
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                  }}
                ></div>
              )}
              {loading ? (
                <>{material ? "Updating..." : "Creating..."}</>
              ) : material ? (
                "Update Material"
              ) : (
                "Create Material"
              )}
            </button>
          </div>
        </form>

        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    </div>
  );
};

export default MaterialForm;
