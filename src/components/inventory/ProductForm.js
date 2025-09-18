// src/components/inventory/ProductForm.js
import React, { useState, useEffect } from "react";
import { inventoryService } from "../../services/inventoryService";
import "./ProductForm.css";

const ProductForm = ({
  product = null,
  materials = [],
  onSave,
  onCancel,
  isOpen,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    description: "",
    price: "",
    category: "",
    status: "active",
    supplier: "",
    unit: "pcs",
  });

  const [bomMaterials, setBomMaterials] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Populate form when editing existing product
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || "",
        sku: product.sku || "",
        description: product.description || "",
        price: product.price?.toString() || "",
        category: product.category || "",
        status: product.status || "active",
        supplier: product.supplier || "",
        unit: product.unit || "pcs",
      });
      setBomMaterials(product.materials || []);
    } else {
      // Reset form for new product
      setFormData({
        name: "",
        sku: "",
        description: "",
        price: "",
        category: "",
        status: "active",
        supplier: "",
        unit: "pcs",
      });
      setBomMaterials([]);
    }
    setErrors({});
  }, [product, isOpen]);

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

  const addMaterial = () => {
    setBomMaterials((prev) => [
      ...prev,
      {
        materialId: "",
        materialName: "",
        materialCode: "",
        quantityPer: 1,
        tempId: Date.now(), // Temporary ID for React keys
      },
    ]);
  };

  const removeMaterial = (index) => {
    setBomMaterials((prev) => prev.filter((_, i) => i !== index));
  };

  const updateMaterial = (index, field, value) => {
    setBomMaterials((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      // If materialId changed, update materialName and materialCode
      if (field === "materialId") {
        const selectedMaterial = materials.find((m) => m.id === value);
        if (selectedMaterial) {
          updated[index].materialName = selectedMaterial.name;
          updated[index].materialCode =
            selectedMaterial.code || selectedMaterial.sku;
        }
      }

      return updated;
    });
  };

  const calculateProductionCapacity = () => {
    if (bomMaterials.length === 0) return null;

    let maxProduction = Infinity;
    let bottlenecks = [];

    bomMaterials.forEach((bomMaterial) => {
      const availableMaterial = materials.find(
        (m) => m.id === bomMaterial.materialId
      );
      if (availableMaterial && bomMaterial.quantityPer > 0) {
        const possibleUnits = Math.floor(
          (availableMaterial.stockQuantity || 0) / bomMaterial.quantityPer
        );
        if (possibleUnits < maxProduction) {
          maxProduction = possibleUnits;
        }
        if (possibleUnits === 0) {
          bottlenecks.push(bomMaterial.materialName || availableMaterial.name);
        }
      }
    });

    return {
      maxProduction: maxProduction === Infinity ? 0 : maxProduction,
      bottlenecks,
    };
  };

  const calculateBOMCost = () => {
    let totalCost = 0;
    bomMaterials.forEach((bomMaterial) => {
      const availableMaterial = materials.find(
        (m) => m.id === bomMaterial.materialId
      );
      if (availableMaterial) {
        totalCost += (availableMaterial.cost || 0) * bomMaterial.quantityPer;
      }
    });
    return totalCost;
  };

  const calculateFinancialProjections = () => {
    const bomCost = calculateBOMCost();
    const productionCapacity = calculateProductionCapacity();
    const price = parseFloat(formData.price) || 0;
    const profitPerUnit = price - bomCost;

    if (!productionCapacity) {
      return null;
    }

    return {
      bomCost,
      profitPerUnit,
      maxProduction: productionCapacity.maxProduction,
      totalPotentialRevenue: productionCapacity.maxProduction * price,
      totalPotentialProfit: productionCapacity.maxProduction * profitPerUnit,
      profitMarginPercentage: price > 0 ? (profitPerUnit / price) * 100 : 0,
      bottlenecks: productionCapacity.bottlenecks,
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form data
    const validation = inventoryService.validateProductData({
      ...formData,
      // Set stock-related fields to defaults since they're calculated
      stockQuantity: 0,
      optimalStockLevel: 0,
      lowStockThreshold: 0,
      cost: 0,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    // Validate materials
    const materialErrors = {};
    bomMaterials.forEach((material, index) => {
      if (!material.materialId) {
        materialErrors[`material_${index}_product`] = "Material is required";
      }
      if (!material.quantityPer || material.quantityPer <= 0) {
        materialErrors[`material_${index}_quantity`] =
          "Quantity must be greater than 0";
      }
    });

    if (Object.keys(materialErrors).length > 0) {
      setErrors(materialErrors);
      return;
    }

    // Require at least one material for production tracking
    if (bomMaterials.length === 0) {
      setErrors({
        submit:
          "Please add at least one material to define the Bill of Materials for production tracking.",
      });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const bomCost = calculateBOMCost();

      const productData = {
        ...formData,
        price: parseFloat(formData.price) || 0,
        cost: bomCost, // Use calculated BOM cost
        stockQuantity: 0, // Stock is calculated from production capacity
        optimalStockLevel: 0, // Not used in production model
        lowStockThreshold: 0, // Not used in production model
        materials: bomMaterials.map((m) => ({
          materialId: m.materialId,
          quantityPer: parseFloat(m.quantityPer),
        })),
      };

      let response;
      if (product) {
        // Update existing product
        response = await inventoryService.updateProduct(
          product.id,
          productData
        );
      } else {
        // Create new product
        response = await inventoryService.createProduct(productData);
      }

      if (response.success) {
        // Show success message
        const action = product ? "updated" : "created";
        alert(`✅ Product ${action} successfully!`);

        // Call onSave callback to refresh the list
        if (onSave) {
          onSave();
        }
      } else {
        // Handle API errors
        setErrors({
          submit: response.error || "Failed to save product",
        });
      }
    } catch (error) {
      console.error("Save product error:", error);
      setErrors({
        submit: "Failed to save product",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: "",
      sku: "",
      description: "",
      price: "",
      category: "",
      status: "active",
      supplier: "",
      unit: "pcs",
    });
    setBomMaterials([]);
    setErrors({});
    if (onCancel) {
      onCancel();
    }
  };

  if (!isOpen) return null;

  const productionCapacity = calculateProductionCapacity();
  const financialProjections = calculateFinancialProjections();

  return (
    <div className="modal-overlay">
      <div className="modal-content large">
        <div className="modal-header">
          <h2>{product ? "✏️ Edit Product" : "➕ Add New Product"}</h2>
          <button className="modal-close" onClick={handleCancel}>
            ✖️
          </button>
        </div>

        <form onSubmit={handleSubmit} className="product-form">
          {/* Basic Product Information */}
          <div className="form-section">
            <h3>📦 Basic Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="name" className="form-label required">
                  Product Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className={`form-input ${errors.name ? "error" : ""}`}
                  placeholder="e.g., Farmgrow 50 Planter, Hydroponic Tower"
                  required
                />
                {errors.name && (
                  <span className="error-message">{errors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="sku" className="form-label required">
                  SKU *
                </label>
                <input
                  type="text"
                  id="sku"
                  name="sku"
                  value={formData.sku}
                  onChange={handleInputChange}
                  className={`form-input ${errors.sku ? "error" : ""}`}
                  placeholder="e.g., FG50, HT100"
                  required
                />
                {errors.sku && (
                  <span className="error-message">{errors.sku}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="category" className="form-label">
                  Category
                </label>
                <input
                  type="text"
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="e.g., Planters, Hydroponic Systems"
                />
              </div>

              <div className="form-group">
                <label htmlFor="unit" className="form-label">
                  Unit
                </label>
                <select
                  id="unit"
                  name="unit"
                  value={formData.unit}
                  onChange={handleInputChange}
                  className="form-input"
                >
                  <option value="pcs">Pieces</option>
                  <option value="units">Units</option>
                  <option value="sets">Sets</option>
                  <option value="systems">Systems</option>
                </select>
              </div>
            </div>

            <div className="form-group full-width">
              <label htmlFor="description" className="form-label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="form-textarea"
                placeholder="Describe the product features, specifications, usage..."
                rows="2"
              />
            </div>
          </div>

          {/* Pricing Information */}
          <div className="form-section">
            <h3>💰 Pricing</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="price" className="form-label required">
                  Selling Price ($) *
                </label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  className={`form-input ${errors.price ? "error" : ""}`}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  required
                />
                {errors.price && (
                  <span className="error-message">{errors.price}</span>
                )}
                <small className="input-help">
                  Price per unit for customers
                </small>
              </div>
            </div>
          </div>

          {/* Bill of Materials (BOM) - Primary Focus */}
          <div className="form-section">
            <div className="section-header">
              <h3>🔧 Bill of Materials (BOM) *</h3>
              <p className="section-description">
                Define what raw materials are needed to manufacture one unit of
                this product. Your production capacity will be calculated based
                on available material stock.
              </p>
              {productionCapacity && (
                <div className="production-capacity">
                  <span className="capacity-label">
                    Current Production Capacity:
                  </span>
                  <span className="capacity-value">
                    {productionCapacity.maxProduction} units
                  </span>
                  {productionCapacity.bottlenecks.length > 0 && (
                    <span className="bottlenecks">
                      ⚠️ Bottlenecks:{" "}
                      {productionCapacity.bottlenecks.join(", ")}
                    </span>
                  )}
                </div>
              )}
              {financialProjections && (
                <div className="bom-cost-summary">
                  <span className="bom-cost-label">Total BOM Cost:</span>
                  <span className="bom-cost-value">
                    ${financialProjections.bomCost.toFixed(2)}
                  </span>
                  <span className="profit-margin">
                    | Profit/Unit: $
                    {financialProjections.profitPerUnit.toFixed(2)} (
                    {financialProjections.profitMarginPercentage.toFixed(1)}%)
                  </span>
                </div>
              )}
            </div>

            <div className="materials-list">
              {bomMaterials.map((material, index) => (
                <div key={material.tempId || index} className="material-row">
                  <div className="material-select">
                    <label>Raw Material</label>
                    <select
                      value={material.materialId}
                      onChange={(e) =>
                        updateMaterial(index, "materialId", e.target.value)
                      }
                      className={`form-input ${
                        errors[`material_${index}_product`] ? "error" : ""
                      }`}
                    >
                      <option value="">Select a material...</option>
                      {materials.map((mat) => (
                        <option key={mat.id} value={mat.id}>
                          {mat.name} ({mat.code || mat.sku || "NO-CODE"}) -
                          Stock: {mat.stockQuantity} {mat.unit}
                        </option>
                      ))}
                    </select>
                    {errors[`material_${index}_product`] && (
                      <span className="error-message">
                        {errors[`material_${index}_product`]}
                      </span>
                    )}
                  </div>

                  <div className="material-quantity">
                    <label>Quantity Needed</label>
                    <input
                      type="number"
                      value={material.quantityPer}
                      onChange={(e) =>
                        updateMaterial(index, "quantityPer", e.target.value)
                      }
                      className={`form-input ${
                        errors[`material_${index}_quantity`] ? "error" : ""
                      }`}
                      placeholder="1"
                      min="0.01"
                      step="0.01"
                    />
                    {errors[`material_${index}_quantity`] && (
                      <span className="error-message">
                        {errors[`material_${index}_quantity`]}
                      </span>
                    )}
                  </div>

                  <div className="material-actions">
                    <button
                      type="button"
                      onClick={() => removeMaterial(index)}
                      className="remove-material-btn"
                      title="Remove Material"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addMaterial}
                className="add-material-btn"
              >
                ➕ Add Material
              </button>
            </div>
          </div>

          {/* Production Projections */}
          {bomMaterials.length > 0 && formData.price && (
            <div className="form-section">
              <h3>📊 Production Projections</h3>
              <div className="projections-grid">
                <div className="projection-card">
                  <div className="projection-label">
                    Max Production Capacity
                  </div>
                  <div className="projection-value primary">
                    {productionCapacity ? productionCapacity.maxProduction : 0}{" "}
                    units
                  </div>
                </div>
                <div className="projection-card">
                  <div className="projection-label">Potential Revenue</div>
                  <div className="projection-value success">
                    $
                    {productionCapacity
                      ? (
                          productionCapacity.maxProduction *
                          (parseFloat(formData.price) || 0)
                        ).toLocaleString()
                      : "0"}
                  </div>
                </div>
                <div className="projection-card">
                  <div className="projection-label">Potential Profit</div>
                  <div className="projection-value success">
                    $
                    {productionCapacity
                      ? (
                          productionCapacity.maxProduction *
                          ((parseFloat(formData.price) || 0) -
                            calculateBOMCost())
                        ).toLocaleString()
                      : "0"}
                  </div>
                </div>
                <div className="projection-card">
                  <div className="projection-label">Profit Margin</div>
                  <div className="projection-value">
                    {formData.price && calculateBOMCost() > 0
                      ? (
                          ((parseFloat(formData.price) - calculateBOMCost()) /
                            parseFloat(formData.price)) *
                          100
                        ).toFixed(1)
                      : "0.0"}
                    %
                  </div>
                </div>
              </div>
              {productionCapacity &&
                productionCapacity.bottlenecks.length > 0 && (
                  <div className="bottlenecks-alert">
                    <h5>⚠️ Production Bottlenecks</h5>
                    <p>
                      The following materials are limiting production:{" "}
                      {productionCapacity.bottlenecks.join(", ")}
                    </p>
                  </div>
                )}
            </div>
          )}

          {/* Additional Information */}
          <div className="form-section">
            <h3>ℹ️ Additional Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="supplier" className="form-label">
                  Supplier
                </label>
                <input
                  type="text"
                  id="supplier"
                  name="supplier"
                  value={formData.supplier}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Supplier name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="status" className="form-label">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="form-input"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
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
                  {product ? "Updating..." : "Creating..."}
                </>
              ) : product ? (
                "💾 Update Product"
              ) : (
                "✅ Create Product"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductForm;
