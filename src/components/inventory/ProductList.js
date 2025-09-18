// src/components/inventory/ProductList.js
import React, { useState, useEffect, useCallback } from "react";
import { inventoryService } from "../../services/inventoryService";
import { materialsService } from "../../services/materialsService";
import ProductForm from "./ProductForm";
import { StatCard, Button } from "../../components/ui";
import "./ProductList.css";

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);

  // Filter and search state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isSearching, setIsSearching] = useState(false);

  // Product form state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Expanded BOM state
  const [expandedBOMs, setExpandedBOMs] = useState(new Set());

  // Helper function to calculate BOM cost for a product
  const calculateBOMCost = (product) => {
    if (!product.materials || product.materials.length === 0) {
      return {
        totalCost: 0,
        hasValidMaterials: false,
        missingMaterials: [],
        materialBreakdown: [],
      };
    }

    let totalCost = 0;
    let missingMaterials = [];
    let materialBreakdown = [];

    product.materials.forEach((material) => {
      const materialItem = materials.find((m) => m.id === material.materialId);
      if (materialItem) {
        const unitCost = materialItem.cost || 0;
        const totalMaterialCost = unitCost * material.quantityPer;
        totalCost += totalMaterialCost;

        materialBreakdown.push({
          name: materialItem.name,
          unitCost,
          quantity: material.quantityPer,
          totalCost: totalMaterialCost,
          unit: materialItem.unit || "pcs",
        });
      } else {
        missingMaterials.push(material.materialId);
      }
    });

    return {
      totalCost,
      hasValidMaterials: product.materials.length > missingMaterials.length,
      missingMaterials,
      materialBreakdown,
    };
  };

  // Calculate production capacity based on available materials
  const calculateProductionCapacity = (product) => {
    if (!product.materials || product.materials.length === 0) {
      return {
        maxProduction: 0,
        bottlenecks: [],
        canProduce: false,
        hasValidBOM: false,
      };
    }

    let maxProduction = Infinity;
    let bottlenecks = [];

    product.materials.forEach((material) => {
      const materialItem = materials.find((m) => m.id === material.materialId);
      if (materialItem && material.quantityPer > 0) {
        const possibleUnits = Math.floor(
          (materialItem.stockQuantity || 0) / material.quantityPer
        );
        if (possibleUnits < maxProduction) {
          maxProduction = possibleUnits;
        }
        if (possibleUnits === 0) {
          bottlenecks.push(materialItem.name);
        }
      }
    });

    const finalMaxProduction = maxProduction === Infinity ? 0 : maxProduction;

    return {
      maxProduction: finalMaxProduction,
      bottlenecks,
      canProduce: finalMaxProduction > 0,
      hasValidBOM: true,
    };
  };

  // Helper function to format product with calculated production capacity as stock
  const formatProductWithProductionCapacity = (product) => {
    const productionCapacity = calculateProductionCapacity(product);
    const bomCost = calculateBOMCost(product);

    // Use production capacity as the effective "stock"
    const effectiveStock = productionCapacity.maxProduction;
    const unitPrice = product.price || 0;


    // Calculate total potential revenue based on production capacity
    const totalPotentialRevenue = effectiveStock * unitPrice;
    const profitPerUnit = unitPrice - bomCost.totalCost;
    const totalPotentialProfit = effectiveStock * profitPerUnit;

    return {
      ...product,
      // Production-based stock values
      effectiveStock,
      productionCapacity,
      bomCostInfo: bomCost,

      // Financial calculations
      unitPrice,
      unitCost: bomCost.totalCost,
      profitPerUnit,
      totalPotentialRevenue,
      totalPotentialProfit,
      profitMarginPercentage:
        unitPrice > 0 ? (profitPerUnit / unitPrice) * 100 : 0,

      // Status indicators
      canProduce: productionCapacity.canProduce,
      stockStatus: productionCapacity.canProduce ? "Can Produce" : "Cannot Produce",

      // Display formatting - Changed to Cedis
      formattedPrice: `GH₵${unitPrice.toFixed(2)}`,
      formattedCost: `GH₵${bomCost.totalCost.toFixed(2)}`,
      formattedProfit: `GH₵${profitPerUnit.toFixed(2)}`,
      formattedRevenue: `GH₵${totalPotentialRevenue.toLocaleString()}`,
      formattedProfitTotal: `GH₵${totalPotentialProfit.toLocaleString()}`,
    };
  };

  // Fetch data functions
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const filters = {};
      if (selectedCategory !== "all") filters.category = selectedCategory;
      if (selectedStatus !== "all") filters.status = selectedStatus;

      const response = await inventoryService.getAllProducts(50, null, filters);

      if (response.success) {
        setProducts(response.data || []);
      } else {
        setError("Failed to fetch products");
      }
    } catch (err) {
      setError(
        `Error: ${
          err.response?.data?.error || err.message || "Unable to fetch products"
        }`
      );
      console.error("Fetch products error:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedStatus]);

  const fetchMaterials = async () => {
    try {
      const response = await materialsService.getAllMaterials(200);
      if (response.success) {
        setMaterials(response.data || []);
      }
    } catch (err) {
      console.error("Fetch materials error:", err);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await inventoryService.getCategories();
      if (response.success) {
        setCategories(response.data || []);
      }
    } catch (err) {
      console.error("Fetch categories error:", err);
    }
  };

  // Event handlers
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchProducts();
      return;
    }

    try {
      setIsSearching(true);
      setError(null);
      const response = await inventoryService.searchProducts(searchQuery);

      if (response.success) {
        setProducts(response.data || []);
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
    setSelectedCategory("all");
    setSelectedStatus("all");
    fetchProducts();
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setShowProductForm(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setShowProductForm(true);
  };

  const handleProductSaved = () => {
    setShowProductForm(false);
    setEditingProduct(null);
    fetchProducts();
  };

  const handleProductFormCancel = () => {
    setShowProductForm(false);
    setEditingProduct(null);
  };

  const handleDeleteProduct = async (product) => {
    if (window.confirm(`Are you sure you want to delete "${product.name}"?`)) {
      try {
        const response = await inventoryService.deleteProduct(product.id);
        if (response.success) {
          alert("Product deleted successfully!");
          fetchProducts();
        }
      } catch (err) {
        alert(
          `Failed to delete product: ${
            err.response?.data?.error || err.message
          }`
        );
      }
    }
  };

  const handleMaterialStockUpdate = async (
    materialId,
    operation,
    quantity = 1
  ) => {
    try {
      const response = await materialsService.updateStock(
        materialId,
        quantity,
        operation
      );
      if (response.success) {
        fetchMaterials();
        const action = operation === "add" ? "added" : "removed";
        alert(`Material stock ${action} successfully!`);
      }
    } catch (err) {
      alert(
        `Failed to update material stock: ${
          err.response?.data?.error || err.message
        }`
      );
    }
  };

  const toggleBOMExpansion = (productId) => {
    setExpandedBOMs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
      } else {
        newSet.add(productId);
      }
      return newSet;
    });
  };

  // Calculate summary stats
  const calculateSummaryStats = () => {
    const formattedProducts = products.map(formatProductWithProductionCapacity);

    const totalRevenue = formattedProducts.reduce(
      (sum, p) => sum + p.totalPotentialRevenue,
      0
    );

    const canProduceProducts = formattedProducts.filter((p) => p.canProduce);
    const cannotProduceProducts = formattedProducts.filter((p) => !p.canProduce);

    return {
      totalProducts: formattedProducts.length,
      canProduceCount: canProduceProducts.length,
      canProduceNames: canProduceProducts.map(p => p.name).join(", ") || "None",
      cannotProduceCount: cannotProduceProducts.length,
      cannotProduceNames: cannotProduceProducts.map(p => p.name).join(", ") || "None",
      totalPotentialRevenue: totalRevenue,
      totalPotentialProfit: formattedProducts.reduce(
        (sum, p) => sum + p.totalPotentialProfit,
        0
      ),
      totalUnitsProducible: formattedProducts.reduce(
        (sum, p) => sum + p.effectiveStock,
        0
      ),
    };
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchMaterials();
  }, [fetchProducts]);

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, selectedStatus, fetchProducts]);

  if (loading) {
    return (
      <div className="product-list-container">
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Loading inventory...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="product-list-container">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={fetchProducts} className="retry-btn">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // All products (no filtering)
  const filteredProducts = products;

  const formattedProducts = filteredProducts.map(
    formatProductWithProductionCapacity
  );
  const summaryStats = calculateSummaryStats();

  return (
    <div className="product-list-container">
      {/* Header */}
      <div className="product-list-header">
        <div className="header-content">
          <h1>Production Inventory</h1>
          <p>Production capacity based on available materials</p>
        </div>
        <div className="header-actions">
          <Button
            onClick={handleAddProduct}
            variant="primary"
          >
            Add New Product
          </Button>
        </div>
      </div>

      {/* Production Summary Stats */}
      <div className="inventory-stats grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-6">
        <StatCard
          number={`GH₵${summaryStats.totalPotentialRevenue.toLocaleString()}`}
          label="Potential Revenue"
          variant="primary"
        />
        <StatCard
          number={summaryStats.totalUnitsProducible}
          label="Units Producible"
          variant="success"
        />
        <StatCard
          number={summaryStats.canProduceNames}
          label="Can Produce"
          variant="success"
        />
        <StatCard
          number={summaryStats.cannotProduceNames}
          label="Cannot Produce"
          variant="error"
        />
      </div>

      {/* Search and Filters */}
      <div className="filters-section">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search products by name or SKU..."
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
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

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

      {/* Products Table */}
      <div className="products-table-container">
        {formattedProducts.length === 0 ? (
          <div className="no-products">
            <h3>No products found</h3>
            <p>
              {searchQuery ||
              selectedCategory !== "all" ||
              selectedStatus !== "all"
                ? "No products match your current filters."
                : "Start by adding your first product!"}
            </p>
          </div>
        ) : (
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>BOM Cost</th>
                <th>Profit/Unit</th>
                <th>Production Capacity</th>
                <th>Potential Revenue</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {formattedProducts.map((product) => (
                <React.Fragment key={product.id}>
                  <tr
                    className={`product-row ${
                      !product.canProduce ? "cannot-produce" : "can-produce"
                    }`}
                  >
                    <td className="product-info">
                      <div className="product-name">{product.name}</div>
                      <div className="product-sku">SKU: {product.sku}</div>
                      {product.category && (
                        <div className="product-category">
                          {product.category}
                        </div>
                      )}
                    </td>
                    <td className="price">{product.formattedPrice}</td>
                    <td className="cost">{product.formattedCost}</td>
                    <td
                      className={`profit ${
                        product.profitPerUnit >= 0 ? "positive" : "negative"
                      }`}
                    >
                      {product.formattedProfit}
                      <div className="profit-percentage">
                        ({product.profitMarginPercentage.toFixed(1)}%)
                      </div>
                    </td>
                    <td className="production-capacity">
                      <div className="capacity-number">
                        {product.effectiveStock} units
                      </div>
                    </td>
                    <td className="revenue">{product.formattedRevenue}</td>
                    <td
                      className={`status ${
                        product.canProduce ? "can-produce" : "cannot-produce"
                      }`}
                    >
                      <span className="status-badge">
                        {product.stockStatus}
                      </span>
                    </td>
                    <td className="actions">
                      <button
                        className="action-btn bom"
                        title="View BOM"
                        onClick={() => toggleBOMExpansion(product.id)}
                      >
                        {expandedBOMs.has(product.id) ? "Hide" : "BOM"}
                      </button>
                      <button
                        className="action-btn edit"
                        title="Edit Product"
                        onClick={() => handleEditProduct(product)}
                      >
                        Edit
                      </button>
                      <button
                        className="action-btn delete"
                        title="Delete Product"
                        onClick={() => handleDeleteProduct(product)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>

                  {/* Expanded BOM Row */}
                  {expandedBOMs.has(product.id) && (
                    <tr className="bom-expansion-row">
                      <td colSpan="8">
                        <div className="bom-details">
                          <h4>Bill of Materials</h4>
                          {product.materials && product.materials.length > 0 ? (
                            <div className="bom-table">
                              <table>
                                <thead>
                                  <tr>
                                    <th>Material</th>
                                    <th>Required Qty</th>
                                    <th>Available Stock</th>
                                    <th>Unit Cost</th>
                                    <th>Total Cost</th>
                                    <th>Can Make</th>
                                    <th>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {product.materials.map((material, index) => {
                                    const materialItem = materials.find(
                                      (m) => m.id === material.materialId
                                    );

                                    if (!materialItem) {
                                      return (
                                        <tr
                                          key={index}
                                          className="missing-material"
                                        >
                                          <td>
                                            Material not found (ID:{" "}
                                            {material.materialId})
                                          </td>
                                          <td>{material.quantityPer}</td>
                                          <td>-</td>
                                          <td>-</td>
                                          <td>-</td>
                                          <td>-</td>
                                          <td>-</td>
                                        </tr>
                                      );
                                    }

                                    const availableStock =
                                      materialItem.stockQuantity || 0;
                                    const unitCost = materialItem.cost || 0;
                                    const totalCost =
                                      unitCost * material.quantityPer;
                                    const canMake = Math.floor(
                                      availableStock / material.quantityPer
                                    );

                                    return (
                                      <tr
                                        key={material.materialId}
                                      >
                                        <td>
                                          <div className="material-name">
                                            {materialItem.name}
                                          </div>
                                          <div className="material-code">
                                            {materialItem.code ||
                                              materialItem.sku ||
                                              "NO-CODE"}
                                          </div>
                                        </td>
                                        <td>
                                          {material.quantityPer}{" "}
                                          {materialItem.unit}
                                        </td>
                                        <td>
                                          {availableStock} {materialItem.unit}
                                        </td>
                                        <td>GH₵{unitCost.toFixed(2)}</td>
                                        <td>GH₵{totalCost.toFixed(2)}</td>
                                        <td>
                                          {canMake} units
                                        </td>
                                        <td>
                                          <button
                                            onClick={() =>
                                              handleMaterialStockUpdate(
                                                materialItem.id,
                                                "add",
                                                10
                                              )
                                            }
                                            className="mini-action-btn add"
                                            title="Add 10 to stock"
                                          >
                                            +10
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p>No materials defined for this product.</p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>


      {/* Product Form Modal */}
      <ProductForm
        product={editingProduct}
        materials={materials}
        onSave={handleProductSaved}
        onCancel={handleProductFormCancel}
        isOpen={showProductForm}
      />
    </div>
  );
};

export default ProductList;
