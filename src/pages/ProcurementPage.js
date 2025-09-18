// src/pages/ProcurementPage.js - Updated for UI Consistency
import React, { useState, useEffect } from "react";
import { materialsService } from "../services/materialsService";
import { inventoryService } from "../services/inventoryService";
import { procurementService } from "../services/procurementService";
import { StatCard, Button } from "../components/ui";
import "./ProcurementPage.css";

const ProcurementPage = () => {
  const [materials, setMaterials] = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [products, setProducts] = useState([]);
  const [procurementNeeds, setProcurementNeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter states
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("priority");
  const [showZeroNeeds, setShowZeroNeeds] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalItems: 0,
    totalCost: 0,
    highPriorityCount: 0,
    categoriesAffected: 0,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch materials and products
      const [materialsResponse, productsResponse] = await Promise.all([
        materialsService.getAllMaterials(500),
        inventoryService.getAllProducts(500),
      ]);

      if (materialsResponse.success && productsResponse.success) {
        const materialsData = materialsResponse.data || [];
        const productsData = productsResponse.data || [];

        setMaterials(materialsData);
        setProducts(productsData);

        // Calculate procurement needs
        const procurement = procurementService.calculateProcurementNeeds(
          materialsData,
          productsData
        );
        setProcurementNeeds(procurement);

        // Calculate stats
        const procurementStats =
          procurementService.calculateProcurementStats(procurement);
        setStats({
          totalItems: procurementStats.totalItems,
          totalCost: procurementStats.totalCost,
          highPriorityCount: procurementStats.highPriorityItems,
          categoriesAffected: procurementStats.categoriesAffected,
        });
      } else {
        setError("Failed to fetch data");
      }
    } catch (err) {
      setError(`Error fetching data: ${err.message}`);
      console.error("Fetch data error:", err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAndSortedData = () => {
    let filtered = procurementNeeds;

    // Filter by priority
    if (priorityFilter !== "all") {
      filtered = filtered.filter((item) => item.priority === priorityFilter);
    }

    // Filter by category
    if (categoryFilter !== "all") {
      filtered = filtered.filter(
        (item) => (item.category || "Uncategorized") === categoryFilter
      );
    }

    // Filter zero needs
    if (!showZeroNeeds) {
      filtered = filtered.filter((item) => item.shortfall > 0);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "priority":
          const priorities = { Critical: 4, High: 3, Medium: 2, Low: 1 };
          return priorities[b.priority] - priorities[a.priority];
        case "cost":
          return b.totalCost - a.totalCost;
        case "quantity":
          return b.shortfall - a.shortfall;
        case "name":
          return a.name.localeCompare(b.name);
        case "urgency":
          return a.daysUntilStockout - b.daysUntilStockout;
        default:
          return 0;
      }
    });

    return filtered;
  };

  const handleBulkPurchase = () => {
    const filteredData = getFilteredAndSortedData();
    const purchaseItems = filteredData.filter((item) => item.shortfall > 0);

    if (purchaseItems.length === 0) {
      alert("No materials need to be purchased based on current filters.");
      return;
    }

    // Generate purchase order
    const purchaseOrder = procurementService.generatePurchaseOrder(
      purchaseItems,
      {
        requestedBy: "Inventory Manager",
        department: "Production",
      }
    );

    const summary = purchaseOrder.items
      .slice(0, 10)
      .map(
        (item) =>
          `${item.description}: ${item.quantity} ${
            item.code !== "NO-CODE" ? `(${item.code})` : ""
          } - GH₵${item.lineTotal.toFixed(2)}`
      )
      .join("\n");

    const displaySummary =
      purchaseOrder.items.length > 10
        ? summary + `\n... and ${purchaseOrder.items.length - 10} more items`
        : summary;

    if (
      window.confirm(
        `Purchase Order: ${
          purchaseOrder.orderNumber
        }\n\n${displaySummary}\n\nTotal Value: GH₵${purchaseOrder.totalValue.toFixed(
          2
        )}\nEstimated Total: GH₵${purchaseOrder.grandTotal.toFixed(
          2
        )}\n\nGenerate purchase order?`
      )
    ) {
      // In a real app, this would integrate with procurement systems
      console.log("Generated Purchase Order:", purchaseOrder);
      alert(
        "Purchase order generated successfully! Check console for details."
      );
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "Critical":
        return "#ef4444";
      case "High":
        return "#f59e0b";
      case "Medium":
        return "#3b82f6";
      case "Low":
        return "#10b981";
      default:
        return "#6b7280";
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case "Critical":
        return "!!";
      case "High":
        return "!";
      case "Medium":
        return "-";
      case "Low":
        return "✓";
      default:
        return "-";
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="procurement-page">
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Loading procurement data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="procurement-page">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={fetchData} className="retry-btn">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const filteredData = getFilteredAndSortedData();
  const categories = [
    ...new Set(materials.map((m) => m.category || "Uncategorized")),
  ].sort();

  return (
    <div className="procurement-page">
      {/* Header */}
      <div className="page-header">
        <div className="header-content">
          <h1>Material Procurement</h1>
          <p>
            Plan and manage material purchases to maintain optimal inventory
            levels
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="procurement-stats grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard
          number={stats.totalItems}
          label="Items to Purchase"
          variant="primary"
        />
        <StatCard
          number={`GH₵${stats.totalCost.toLocaleString()}`}
          label="Total Cost Estimate"
          variant="info"
        />
        <StatCard
          number={stats.highPriorityCount}
          label="High Priority Items"
          variant="error"
        />
        <StatCard
          number={stats.categoriesAffected}
          label="Categories Affected"
          variant="warning"
        />
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-controls">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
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
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="priority">Sort by Priority</option>
            <option value="cost">Sort by Cost</option>
            <option value="quantity">Sort by Quantity</option>
            <option value="urgency">Sort by Urgency</option>
            <option value="name">Sort by Name</option>
          </select>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showZeroNeeds}
              onChange={(e) => setShowZeroNeeds(e.target.checked)}
            />
            Show items with no procurement needs
          </label>
        </div>
      </div>

      {/* Procurement Table */}
      <div className="procurement-table-container">
        {filteredData.length === 0 ? (
          <div className="no-data">
            <h3>All materials are at optimal levels</h3>
            <p>No procurement needed based on current filters.</p>
          </div>
        ) : (
          <table className="procurement-table">
            <thead>
              <tr>
                <th>Priority</th>
                <th>Material</th>
                <th>Current</th>
                <th>Optimal</th>
                <th>Needed</th>
                <th>Unit Cost</th>
                <th>Total Cost</th>
                <th>Urgency</th>
                <th>Affects</th>
              </tr>
            </thead>

            <tbody>
              {filteredData.map((item) => (
                <tr
                  key={item.id}
                  className={`procurement-row priority-${item.priority.toLowerCase()} ${
                    item.isUrgent ? "urgent" : ""
                  }`}
                >
                  <td className="priority">
                    <span
                      className="priority-badge"
                      style={{
                        backgroundColor: getPriorityColor(item.priority),
                      }}
                    >
                      {getPriorityIcon(item.priority)} {item.priority}
                    </span>
                  </td>

                  <td className="material-info">
                    <div className="material-name">{item.name}</div>
                    <div className="material-code">
                      Code: {item.code || "NO-CODE"}
                    </div>
                    <div className="material-category">
                      {item.category || "Uncategorized"}
                    </div>
                  </td>

                  <td className="current-stock">
                    <span
                      className={`stock-value ${
                        item.currentStock <= (item.lowStockThreshold || 10)
                          ? "low"
                          : "good"
                      }`}
                    >
                      {item.currentStock} {item.unit || "pcs"}
                    </span>
                  </td>

                  <td className="optimal-stock">
                    <span className="optimal-value">
                      {item.optimalStock} {item.unit || "pcs"}
                    </span>
                  </td>

                  <td className="needed-stock">
                    <span
                      className={`needed-value ${
                        item.shortfall > 0 ? "shortage" : "sufficient"
                      }`}
                    >
                      {item.shortfall > 0 ? item.shortfall : 0}{" "}
                      {item.unit || "pcs"}
                    </span>
                  </td>

                  <td className="unit-cost">
                    GH₵{(item.cost || 0).toFixed(2)}
                  </td>

                  <td className="total-cost">
                    GH₵{item.totalCost.toFixed(2)}
                  </td>

                  <td className="urgency">
                    <span
                      className={`urgency-value ${
                        item.daysUntilStockout <= 7 ? "urgent" : "normal"
                      }`}
                    >
                      {item.daysUntilStockout <= 0
                        ? "Out of Stock"
                        : `${item.daysUntilStockout} days`}
                    </span>
                  </td>

                  <td className="affected-products">
                    <span className="products-count">
                      {item.affectedProducts.length} product
                      {item.affectedProducts.length !== 1 ? "s" : ""}
                    </span>
                    {item.affectedProducts.length > 0 && (
                      <div className="products-tooltip">
                        {item.affectedProducts.map((product) => (
                          <div key={product.id} className="product-item">
                            {product.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Summary Footer */}
      {filteredData.length > 0 && (
        <div className="summary-footer">
          <div className="summary-content">
            <div className="summary-item">
              <strong>Items to Purchase:</strong>{" "}
              {filteredData.filter((item) => item.shortfall > 0).length}
            </div>
            <div className="summary-item">
              <strong>Estimated Total Cost:</strong> GH₵
              {filteredData
                .filter((item) => item.shortfall > 0)
                .reduce((sum, item) => sum + item.totalCost, 0)
                .toFixed(2)}
            </div>
            <div className="summary-item">
              <strong>Critical/High Priority:</strong>{" "}
              {
                filteredData.filter(
                  (item) =>
                    (item.priority === "Critical" ||
                      item.priority === "High") &&
                    item.shortfall > 0
                ).length
              }
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProcurementPage;
