// src/services/procurementService.js
import { apiService } from "./api";

export const procurementService = {
  // Calculate procurement needs for all materials
  calculateProcurementNeeds: (materials, products) => {
    return materials.map((material) => {
      const analysis = procurementService.analyzeMaterial(material, products);
      return {
        ...material,
        ...analysis,
      };
    });
  },

  // Analyze a single material for procurement needs
  analyzeMaterial: (material, products) => {
    const currentStock = material.stockQuantity || 0;
    const optimalStock = procurementService.calculateOptimalStock(material);
    const shortfall = Math.max(0, optimalStock - currentStock);
    const cost = material.cost || 0;
    const totalCost = shortfall * cost;

    // Find products that use this material
    const affectedProducts = products.filter(
      (product) =>
        product.materials &&
        product.materials.some((mat) => mat.materialId === material.id)
    );

    // Calculate various metrics
    const priority = procurementService.calculatePriority(
      material,
      shortfall,
      affectedProducts
    );
    const urgencyInfo = procurementService.calculateUrgency(
      material,
      affectedProducts
    );
    const consumptionRate = procurementService.calculateConsumptionRate(
      material,
      products
    );
    const leadTime = material.leadTimeDays || 7; // Default 7 days

    return {
      currentStock,
      optimalStock,
      shortfall,
      totalCost,
      priority,
      affectedProducts,
      urgencyInfo,
      consumptionRate,
      leadTime,
      isUrgent:
        shortfall > 0 && currentStock <= (material.lowStockThreshold || 10),
      daysUntilStockout: procurementService.calculateDaysUntilStockout(
        currentStock,
        consumptionRate
      ),
      reorderPoint: procurementService.calculateReorderPoint(
        consumptionRate,
        leadTime
      ),
      economicOrderQuantity: procurementService.calculateEOQ(
        material,
        consumptionRate
      ),
    };
  },

  // Calculate optimal stock level
  calculateOptimalStock: (material) => {
    // Priority: explicit optimalStockLevel > 2x lowStockThreshold > default formula
    if (material.optimalStockLevel && material.optimalStockLevel > 0) {
      return material.optimalStockLevel;
    }

    if (material.lowStockThreshold && material.lowStockThreshold > 0) {
      return material.lowStockThreshold * 2;
    }

    // Default formula based on cost and category
    const baseCost = material.cost || 1;
    if (baseCost < 1) return 50; // Low cost items - keep more
    if (baseCost < 10) return 30; // Medium cost items
    if (baseCost < 50) return 20; // Higher cost items - keep less
    return 10; // Expensive items - minimal stock
  },

  // Calculate stock ordering status
  calculatePriority: (material, shortfall, affectedProducts) => {
    const currentStock = material.stockQuantity || 0;
    const lowThreshold = material.lowStockThreshold || 10;
    const optimalStock = procurementService.calculateOptimalStock(material);

    // Determine ordering status based on stock levels
    if (currentStock === 0) {
      return "Out of Stock";
    } else if (currentStock <= lowThreshold * 0.5) {
      return "Critical Low";
    } else if (currentStock <= lowThreshold) {
      return "Low Stock";
    } else if (currentStock < optimalStock) {
      return "Below Optimal";
    } else {
      return "Adequate Stock";
    }
  },

  // Calculate urgency information based on stock levels
  calculateUrgency: (material, affectedProducts) => {
    const currentStock = material.stockQuantity || 0;
    const lowThreshold = material.lowStockThreshold || 10;

    if (currentStock === 0) {
      return {
        level: "Immediate",
        message: "Out of stock - Order immediately",
        daysRemaining: 0,
        action: "Place emergency order",
      };
    } else if (currentStock <= lowThreshold * 0.5) {
      return {
        level: "Urgent",
        message: "Critical low stock",
        daysRemaining: Math.floor(
          currentStock /
            procurementService.estimateConsumptionRate(
              material,
              affectedProducts
            )
        ),
        action: "Order within 24 hours",
      };
    } else if (currentStock <= lowThreshold) {
      return {
        level: "Soon",
        message: "Below reorder point",
        daysRemaining: Math.floor(
          currentStock /
            procurementService.estimateConsumptionRate(
              material,
              affectedProducts
            )
        ),
        action: "Order within 1 week",
      };
    } else {
      const consumptionRate = procurementService.estimateConsumptionRate(
        material,
        affectedProducts
      );
      const daysRemaining =
        consumptionRate > 0 ? Math.floor(currentStock / consumptionRate) : 999;

      return {
        level: "Normal",
        message: "Stock replenishment",
        daysRemaining,
        action: "Order when convenient",
      };
    }
  },

  // Estimate consumption rate based on affected products
  estimateConsumptionRate: (material, affectedProducts) => {
    if (affectedProducts.length === 0) return 0.5; // Base consumption rate

    // Calculate based on product demand (simplified)
    let totalDemand = 0;
    affectedProducts.forEach((product) => {
      const materialUsage = product.materials?.find(
        (mat) => mat.materialId === material.id
      );
      if (materialUsage) {
        // Estimate product demand based on optimal stock levels
        const productDemand = (product.optimalStockLevel || 10) / 30; // Monthly demand ÷ 30 days
        totalDemand += productDemand * materialUsage.quantityPer;
      }
    });

    return Math.max(0.1, totalDemand); // Minimum 0.1 units per day
  },

  // Calculate consumption rate (daily usage)
  calculateConsumptionRate: (material, products) => {
    return procurementService.estimateConsumptionRate(
      material,
      products.filter(
        (product) =>
          product.materials &&
          product.materials.some((mat) => mat.materialId === material.id)
      )
    );
  },

  // Calculate days until stockout
  calculateDaysUntilStockout: (currentStock, consumptionRate) => {
    if (currentStock <= 0) return 0;
    if (consumptionRate <= 0) return 999;
    return Math.floor(currentStock / consumptionRate);
  },

  // Calculate reorder point
  calculateReorderPoint: (consumptionRate, leadTimeDays) => {
    const safetyStock = consumptionRate * 3; // 3 days safety stock
    return Math.ceil(consumptionRate * leadTimeDays + safetyStock);
  },

  // Calculate Economic Order Quantity (EOQ)
  calculateEOQ: (material, consumptionRate) => {
    const annualDemand = consumptionRate * 365;
    const orderingCost = material.orderingCost || 25; // Default $25 per order
    const holdingCostPercentage = 0.25; // 25% of item value per year
    const holdingCost = (material.cost || 1) * holdingCostPercentage;

    if (holdingCost <= 0 || annualDemand <= 0)
      return Math.max(10, material.lowStockThreshold || 10);

    const eoq = Math.sqrt((2 * annualDemand * orderingCost) / holdingCost);
    return Math.ceil(Math.max(eoq, 1));
  },

  // Generate purchase recommendations
  generatePurchaseRecommendations: (procurementData) => {
    const recommendations = [];

    procurementData.forEach((material) => {
      if (material.shortfall > 0) {
        const recommendation = {
          materialId: material.id,
          materialName: material.name,
          materialCode: material.code || "NO-CODE",
          priority: material.priority,
          currentStock: material.currentStock,
          optimalStock: material.optimalStock,
          recommendedQuantity:
            procurementService.calculateRecommendedPurchaseQuantity(material),
          unitCost: material.cost || 0,
          supplier: material.supplier || "TBD",
          urgency: material.urgencyInfo,
          affectedProductsCount: material.affectedProducts.length,
          estimatedDelivery:
            procurementService.calculateEstimatedDelivery(material),
          notes: procurementService.generateRecommendationNotes(material),
        };

        recommendation.totalCost =
          recommendation.recommendedQuantity * recommendation.unitCost;
        recommendations.push(recommendation);
      }
    });

    // Sort by stock status and urgency
    return recommendations.sort((a, b) => {
      const stockStatusOrder = {
        "Out of Stock": 5,
        "Critical Low": 4,
        "Low Stock": 3,
        "Below Optimal": 2,
        "Adequate Stock": 1,
      };
      const aStatus = stockStatusOrder[a.priority] || 0;
      const bStatus = stockStatusOrder[b.priority] || 0;

      if (aStatus !== bStatus) {
        return bStatus - aStatus;
      }

      // If same stock status, sort by urgency (days remaining)
      return a.urgency.daysRemaining - b.urgency.daysRemaining;
    });
  },

  // Calculate recommended purchase quantity
  calculateRecommendedPurchaseQuantity: (material) => {
    const shortfall = material.shortfall || 0;
    const eoq = material.economicOrderQuantity || shortfall;

    // Consider minimum order quantities and package sizes
    const minOrderQty = material.minimumOrderQuantity || 1;
    const packageSize = material.packageSize || 1;

    let recommendedQty = Math.max(shortfall, eoq, minOrderQty);

    // Round up to nearest package size
    if (packageSize > 1) {
      recommendedQty = Math.ceil(recommendedQty / packageSize) * packageSize;
    }

    return recommendedQty;
  },

  // Calculate estimated delivery date
  calculateEstimatedDelivery: (material) => {
    const leadTime = material.leadTimeDays || 7;
    const processingDays = 1; // Order processing time
    const totalDays = leadTime + processingDays;

    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + totalDays);

    return deliveryDate.toISOString().split("T")[0]; // Return YYYY-MM-DD format
  },

  // Generate recommendation notes
  generateRecommendationNotes: (material) => {
    const notes = [];

    if (material.currentStock === 0) {
      notes.push("⚠️ OUT OF STOCK - Immediate action required");
    } else if (material.daysUntilStockout <= 3) {
      notes.push(
        `🚨 Only ${material.daysUntilStockout} days of stock remaining`
      );
    }

    if (material.affectedProducts.length > 5) {
      notes.push(`📦 Affects ${material.affectedProducts.length} products`);
    }

    if (material.totalCost > 1000) {
      notes.push("💰 High cost impact - consider alternative suppliers");
    }

    if (material.economicOrderQuantity > material.shortfall * 2) {
      notes.push("📊 Consider EOQ for better cost efficiency");
    }

    return notes;
  },

  // Calculate procurement statistics
  calculateProcurementStats: (procurementData) => {
    const itemsNeedingPurchase = procurementData.filter(
      (item) => item.shortfall > 0
    );

    const totalCost = itemsNeedingPurchase.reduce(
      (sum, item) => sum + item.totalCost,
      0
    );

    // Count by stock status instead of priority
    const outOfStockItems = itemsNeedingPurchase.filter(
      (item) => item.priority === "Out of Stock"
    );
    const criticalLowItems = itemsNeedingPurchase.filter(
      (item) => item.priority === "Critical Low"
    );
    const lowStockItems = itemsNeedingPurchase.filter(
      (item) => item.priority === "Low Stock"
    );
    const belowOptimalItems = itemsNeedingPurchase.filter(
      (item) => item.priority === "Below Optimal"
    );

    const urgentItems = itemsNeedingPurchase.filter(
      (item) =>
        item.priority === "Out of Stock" || item.priority === "Critical Low"
    );

    const categoriesAffected = new Set(
      itemsNeedingPurchase.map((item) => item.category || "Uncategorized")
    );

    return {
      totalItems: itemsNeedingPurchase.length,
      totalCost: totalCost,
      averageCost:
        itemsNeedingPurchase.length > 0
          ? totalCost / itemsNeedingPurchase.length
          : 0,
      outOfStockItems: outOfStockItems.length,
      criticalLowItems: criticalLowItems.length,
      lowStockItems: lowStockItems.length,
      belowOptimalItems: belowOptimalItems.length,
      urgentItems: urgentItems.length,
      highPriorityItems: urgentItems.length, // Keep for backward compatibility
      categoriesAffected: categoriesAffected.size,
      estimatedOrderValue: totalCost * 1.1, // Add 10% for shipping, taxes, etc.
      topCategories:
        procurementService.getTopCategoriesByCost(itemsNeedingPurchase),
      mostExpensiveItems: itemsNeedingPurchase
        .sort((a, b) => b.totalCost - a.totalCost)
        .slice(0, 5),
    };
  },

  // Get top categories by total cost
  getTopCategoriesByCost: (items) => {
    const categoryTotals = new Map();

    items.forEach((item) => {
      const category = item.category || "Uncategorized";
      const currentTotal = categoryTotals.get(category) || 0;
      categoryTotals.set(category, currentTotal + item.totalCost);
    });

    return Array.from(categoryTotals.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([category, total]) => ({
        category,
        total,
        formattedTotal: `$${total.toFixed(2)}`,
      }));
  },

  // Export procurement data to CSV format
  exportToCsv: (procurementData) => {
    const headers = [
      "Priority",
      "Material Name",
      "Code",
      "Category",
      "Current Stock",
      "Optimal Stock",
      "Needed",
      "Unit Cost",
      "Total Cost",
      "Supplier",
      "Days Until Stockout",
      "Affected Products",
    ];

    const rows = procurementData
      .filter((item) => item.shortfall > 0)
      .map((item) => [
        item.priority,
        item.name,
        item.code || "NO-CODE",
        item.category || "Uncategorized",
        item.currentStock,
        item.optimalStock,
        item.shortfall,
        (item.cost || 0).toFixed(2),
        item.totalCost.toFixed(2),
        item.supplier || "TBD",
        item.daysUntilStockout,
        item.affectedProducts.map((p) => p.name).join("; "),
      ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    return csvContent;
  },

  // Send low stock alert via backend API
  sendLowStockAlert: async (recipientEmail = null) => {
    try {
      const result = await apiService.post("/emails/low-stock-alert", {
        recipientEmail: recipientEmail,
      });

      if (result.success) {
        return {
          success: true,
          message: result.message,
          data: result.data,
        };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error("Error sending low stock alert:", error);
      return { success: false, error: error.message };
    }
  },
  generatePurchaseOrder: (selectedItems, orderInfo = {}) => {
    const totalValue = selectedItems.reduce(
      (sum, item) => sum + item.totalCost,
      0
    );

    return {
      orderNumber: `PO-${Date.now()}`,
      orderDate: new Date().toISOString().split("T")[0],
      requestedBy: orderInfo.requestedBy || "System",
      department: orderInfo.department || "Inventory Management",
      totalItems: selectedItems.length,
      totalValue: totalValue,
      estimatedTax: totalValue * 0.08, // 8% tax estimate
      estimatedShipping: totalValue > 500 ? 0 : 50, // Free shipping over $500
      grandTotal: totalValue + totalValue * 0.08 + (totalValue > 500 ? 0 : 50),
      items: selectedItems.map((item, index) => ({
        lineNumber: index + 1,
        materialId: item.id,
        description: item.name,
        code: item.code || "NO-CODE",
        quantity: item.recommendedQuantity || item.shortfall,
        unitPrice: item.cost || 0,
        lineTotal:
          (item.recommendedQuantity || item.shortfall) * (item.cost || 0),
        supplier: item.supplier || "TBD",
        expectedDelivery: procurementService.calculateEstimatedDelivery(item),
        priority: item.priority,
        notes: item.notes ? item.notes.join(", ") : "",
      })),
      approvalRequired: totalValue > 1000,
      status: "Draft",
      createdAt: new Date().toISOString(),
    };
  },
};
