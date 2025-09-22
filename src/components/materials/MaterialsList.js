// src/components/materials/MaterialsList.js - Updated to match Products page design
import React, { useState, useEffect, useCallback } from "react";
import { materialsService } from "../../services/materialsService";
import { StatCard, Button } from "../ui";
import "./MaterialsList.css";

const MaterialsList = ({ onAddMaterial, onEditMaterial }) => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isSearching, setIsSearching] = useState(false);
  const [categories, setCategories] = useState([]);

  // Load materials from Firebase
  const fetchMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await materialsService.getAllMaterials(200);

      if (response.success) {
        setMaterials(response.data || []);
      } else {
        setError("Failed to fetch materials");
      }
    } catch (err) {
      setError(`Error: ${err.response?.data?.error || err.message || "Unable to fetch materials"}`);
      console.error("Fetch materials error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = async () => {
    try {
      // Extract unique categories from materials
      const uniqueCategories = [...new Set(materials.map(m => m.category).filter(Boolean))].sort();
      setCategories(uniqueCategories);
    } catch (err) {
      console.error("Fetch categories error:", err);
    }
  };

  // Event handlers
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchMaterials();
      return;
    }

    setIsSearching(true);
    setError(null);

    // Client-side search since we load all materials
    setTimeout(() => {
      setIsSearching(false);
    }, 300);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedStatus("all");
    fetchMaterials();
  };

  const handleDeleteMaterial = async (material) => {
    if (window.confirm(`Are you sure you want to delete "${material.name}"?`)) {
      try {
        const response = await materialsService.deleteMaterial(material.id);
        if (response.success) {
          alert("Material deleted successfully!");
          fetchMaterials();
        } else {
          alert(`Failed to delete material: ${response.error}`);
        }
      } catch (err) {
        alert(`Failed to delete material: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  const handleStockUpdate = async (materialId, operation, quantity = 1) => {
    try {
      const material = materials.find(m => m.id === materialId);
      if (!material) {
        alert("Material not found!");
        return;
      }

      const newStock = operation === "add"
        ? material.stockQuantity + quantity
        : Math.max(0, material.stockQuantity - quantity);

      const response = await materialsService.updateMaterial(materialId, {
        ...material,
        stockQuantity: newStock,
      });

      if (response.success) {
        setMaterials(prev => prev.map(m =>
          m.id === materialId ? { ...m, stockQuantity: newStock } : m
        ));
        const action = operation === "add" ? "added" : "removed";
        alert(`Stock ${action} successfully!`);
      } else {
        alert(`Failed to update stock: ${response.error}`);
      }
    } catch (error) {
      console.error("Error updating stock:", error);
      alert(`Error updating stock: ${error.message}`);
    }
  };

  // Calculate summary stats
  const calculateSummaryStats = () => {
    const filteredMaterials = getFilteredMaterials();

    return {
      totalMaterials: filteredMaterials.length,
      totalValue: filteredMaterials.reduce((total, m) =>
        total + (m.stockQuantity || 0) * (m.cost || 0), 0
      ),
      inStockCount: filteredMaterials.filter(m =>
        (m.stockQuantity || 0) > (m.lowStockThreshold || 10)
      ).length,
      lowStockCount: filteredMaterials.filter(m => {
        const stock = m.stockQuantity || 0;
        const threshold = m.lowStockThreshold || 10;
        return stock <= threshold && stock > 0;
      }).length,
      outOfStockCount: filteredMaterials.filter(m => (m.stockQuantity || 0) === 0).length,
    };
  };

  // Filter materials based on search and filters
  const getFilteredMaterials = () => {
    return materials.filter((material) => {
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          material.name?.toLowerCase().includes(query) ||
          material.code?.toLowerCase().includes(query) ||
          material.category?.toLowerCase().includes(query) ||
          material.supplier?.toLowerCase().includes(query) ||
          material.description?.toLowerCase().includes(query);

        if (!matchesSearch) return false;
      }

      // Category filter
      if (selectedCategory !== "all" && material.category !== selectedCategory) {
        return false;
      }

      // Status filter
      if (selectedStatus !== "all") {
        const stock = material.stockQuantity || 0;
        const threshold = material.lowStockThreshold || 10;

        if (selectedStatus === "in-stock" && stock <= threshold) return false;
        if (selectedStatus === "low-stock" && (stock > threshold || stock === 0)) return false;
        if (selectedStatus === "out-of-stock" && stock > 0) return false;
      }

      return true;
    });
  };

  const filteredMaterials = getFilteredMaterials();
  const summaryStats = calculateSummaryStats();

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  useEffect(() => {
    fetchCategories();
  }, [materials]);

  // Expose refresh function for MaterialForm
  useEffect(() => {
    window.refreshMaterialsList = fetchMaterials;
    return () => {
      delete window.refreshMaterialsList;
    };
  }, [fetchMaterials]);

  if (loading) {
    return (
      <div className="materials-list-container">
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Loading materials...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="materials-list-container">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={fetchMaterials} className="retry-btn">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="materials-list-container">
      {/* Header */}
      <div className="materials-list-header">
        <div className="header-content">
          <h1>Materials Inventory</h1>
          <p>Manage raw materials and components for production</p>
        </div>
        <div className="header-actions">
          <Button onClick={onAddMaterial} variant="primary">
            Add New Material
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="inventory-stats grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
        <StatCard
          number={`GH₵${summaryStats.totalValue.toLocaleString()}`}
          label="Total Value"
          variant="primary"
        />
        <StatCard
          number={summaryStats.totalMaterials}
          label="Total Materials"
          variant="info"
        />
        <StatCard
          number={summaryStats.inStockCount}
          label="In Stock"
          variant="success"
        />
        <StatCard
          number={summaryStats.lowStockCount}
          label="Low Stock"
          variant="warning"
        />
        <StatCard
          number={summaryStats.outOfStockCount}
          label="Out of Stock"
          variant="error"
        />
      </div>

      {/* Search and Filters */}
      <div className="filters-section">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search materials by name, code, category, or supplier..."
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
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>

          <button onClick={handleClearSearch} className="clear-filters-btn">
            Clear Filters
          </button>
        </div>
      </div>

      {/* Materials Table */}
      <div className="materials-table-container">
        {filteredMaterials.length === 0 ? (
          <div className="no-materials">
            <h3>No materials found</h3>
            <p>
              {searchQuery || selectedCategory !== "all" || selectedStatus !== "all"
                ? "No materials match your current filters."
                : "Start by adding your first material!"}
            </p>
          </div>
        ) : (
          <table className="materials-table">
            <thead>
              <tr>
                <th>Material</th>
                <th>Stock</th>
                <th>Unit Cost</th>
                <th>Total Value</th>
                <th>Status</th>
                <th>Stock Actions</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.map((material) => {
                const stock = material.stockQuantity || 0;
                const threshold = material.lowStockThreshold || 10;
                const isLowStock = stock <= threshold && stock > 0;
                const isOutOfStock = stock === 0;

                return (
                  <tr key={material.id} className={`material-row ${
                    isOutOfStock ? "out-of-stock" : isLowStock ? "low-stock" : "in-stock"
                  }`}>
                    <td className="material-info">
                      <div className="material-name">{material.name}</div>
                      <div className="material-code">Code: {material.code || "NO-CODE"}</div>
                      {material.category && (
                        <div className="material-category">{material.category}</div>
                      )}
                      {material.supplier && (
                        <div className="material-supplier">Supplier: {material.supplier}</div>
                      )}
                    </td>
                    <td className="stock">
                      <div className="stock-quantity">{stock} {material.unit || "pcs"}</div>
                      <div className="stock-threshold">Alert at: {threshold}</div>
                    </td>
                    <td className="cost">GH₵{(material.cost || 0).toFixed(2)}</td>
                    <td className="total-value">
                      GH₵{(stock * (material.cost || 0)).toFixed(2)}
                    </td>
                    <td className={`status ${
                      isOutOfStock ? "out-of-stock" : isLowStock ? "low-stock" : "in-stock"
                    }`}>
                      <span className="status-badge">
                        {isOutOfStock ? "Out of Stock" : isLowStock ? "Low Stock" : "In Stock"}
                      </span>
                    </td>
                    <td className="stock-actions">
                      <div className="stock-controls">
                        <button
                          className="stock-btn subtract"
                          onClick={() => handleStockUpdate(material.id, "subtract", 1)}
                          disabled={stock <= 0}
                          title="Remove 1"
                        >
                          -
                        </button>
                        <button
                          className="stock-btn add"
                          onClick={() => handleStockUpdate(material.id, "add", 1)}
                          title="Add 1"
                        >
                          +
                        </button>
                      </div>
                      <div className="bulk-actions">
                        <button
                          className="bulk-btn"
                          onClick={() => {
                            const qty = prompt("Enter quantity to add:");
                            if (qty && !isNaN(qty) && parseInt(qty) > 0) {
                              handleStockUpdate(material.id, "add", parseInt(qty));
                            }
                          }}
                          title="Add bulk stock"
                        >
                          + Bulk
                        </button>
                        <button
                          className="bulk-btn"
                          onClick={() => {
                            const qty = prompt("Enter quantity to remove:");
                            if (qty && !isNaN(qty) && parseInt(qty) > 0) {
                              handleStockUpdate(material.id, "subtract", parseInt(qty));
                            }
                          }}
                          title="Remove bulk stock"
                        >
                          - Bulk
                        </button>
                      </div>
                    </td>
                    <td className="actions">
                      <div className="action-buttons">
                        <button
                          className="action-btn edit"
                          title="Edit Material"
                          onClick={() => onEditMaterial(material)}
                        >
                          Edit
                        </button>
                        <button
                          className="action-btn delete"
                          title="Delete Material"
                          onClick={() => handleDeleteMaterial(material)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
};

export default MaterialsList;