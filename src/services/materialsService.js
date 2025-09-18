// src/services/materialsService.js - Standardized with axios
import { apiService } from "./api";

export const materialsService = {
  // Get all materials
  getAllMaterials: async (limit = 200, startAfter = null, filters = {}) => {
    try {
      console.log("📦 Fetching materials from API...");
      const data = await apiService.get("/materials", { limit, startAfter, ...filters });
      console.log(`✅ Loaded ${data.data.length} materials`);
      return data;
    } catch (error) {
      console.error("Error fetching materials:", error);
      return { success: false, error: error.message };
    }
  },

  // Create new material
  createMaterial: async (materialData) => {
    try {
      console.log("➕ Creating material:", materialData.name);

      // Client-side validation
      const validation = materialsService.validateMaterial(materialData);
      if (!validation.isValid) {
        return { success: false, error: validation.errors };
      }

      const data = await apiService.post("/materials", materialData);
      console.log("✅ Material created successfully");
      return data;
    } catch (error) {
      console.error("Error creating material:", error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message 
      };
    }
  },

  // Update material
  updateMaterial: async (materialId, materialData) => {
    try {
      console.log("📝 Updating material:", materialId);

      const validation = materialsService.validateMaterial(materialData);
      if (!validation.isValid) {
        return { success: false, error: validation.errors };
      }

      const data = await apiService.put(`/materials/${materialId}`, materialData);
      console.log("✅ Material updated successfully");
      return data;
    } catch (error) {
      console.error("Error updating material:", error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message 
      };
    }
  },

  // Delete material
  deleteMaterial: async (materialId) => {
    try {
      console.log("🗑️ Deleting material:", materialId);
      const data = await apiService.delete(`/materials/${materialId}`);
      console.log("✅ Material deleted successfully");
      return data;
    } catch (error) {
      console.error("Error deleting material:", error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message 
      };
    }
  },

  // Get materials statistics
  getMaterialsStats: async () => {
    try {
      const data = await apiService.get("/materials/stats");
      return data;
    } catch (error) {
      console.error("Error fetching materials stats:", error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message 
      };
    }
  },

  // Search materials
  searchMaterials: async (searchQuery) => {
    try {
      // For now, get all and filter client-side (can optimize later)
      const response = await materialsService.getAllMaterials();

      if (!response.success) {
        return response;
      }

      const filtered = response.data.filter(
        (material) =>
          material.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          material.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          material.category?.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return { success: true, data: filtered };
    } catch (error) {
      console.error("Error searching materials:", error);
      return { success: false, error: error.message };
    }
  },

  // Validation helper (same as before)
  validateMaterial: (materialData) => {
    const errors = {};

    if (!materialData.name?.trim()) {
      errors.name = "Material name is required";
    }

    if (!materialData.code?.trim()) {
      errors.code = "Material code is required";
    }

    if (materialData.cost !== undefined && materialData.cost !== "") {
      const cost = parseFloat(materialData.cost);
      if (isNaN(cost) || cost < 0) {
        errors.cost = "Cost must be a valid positive number";
      }
    }

    if (
      materialData.stockQuantity !== undefined &&
      materialData.stockQuantity !== ""
    ) {
      const stock = parseInt(materialData.stockQuantity);
      if (isNaN(stock) || stock < 0) {
        errors.stockQuantity = "Stock quantity must be a valid positive number";
      }
    }

    if (
      materialData.lowStockThreshold !== undefined &&
      materialData.lowStockThreshold !== ""
    ) {
      const threshold = parseInt(materialData.lowStockThreshold);
      if (isNaN(threshold) || threshold < 0) {
        errors.lowStockThreshold =
          "Low stock threshold must be a valid positive number";
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  // Helper functions (same as before)
  getStockStatus: (material) => {
    const stock = material.stockQuantity || 0;
    const threshold = material.lowStockThreshold || 10;

    if (stock === 0) return "Out of Stock";
    if (stock <= threshold) return "Low Stock";
    return "In Stock";
  },

  getStockStatusColor: (material) => {
    const stock = material.stockQuantity || 0;
    const threshold = material.lowStockThreshold || 10;

    if (stock === 0) return "#ef4444"; // Red
    if (stock <= threshold) return "#f59e0b"; // Orange
    return "#10b981"; // Green
  },

  formatMaterialForDisplay: (material) => {
    return {
      ...material,
      formattedCost: material.cost
        ? `GHS ${material.cost.toFixed(2)}`
        : "GHS 0.00",
      displayName: material.name || "Unnamed Material",
      displayCode: material.code || "NO-CODE",
      displayCategory: material.category || "Uncategorized",
      displayUnit: material.unit || "pcs",
      stockStatus: materialsService.getStockStatus(material),
      stockStatusColor: materialsService.getStockStatusColor(material),
      isLowStock:
        (material.stockQuantity || 0) <= (material.lowStockThreshold || 10),
      isOutOfStock: (material.stockQuantity || 0) === 0,
    };
  },

  // Legacy methods that some components might still use
  getMaterialById: async (materialId) => {
    const response = await materialsService.getAllMaterials();
    if (!response.success) return response;

    const material = response.data.find((m) => m.id === materialId);
    return material
      ? { success: true, data: material }
      : { success: false, error: "Material not found" };
  },

  getCategories: async () => {
    const response = await this.getAllMaterials();
    if (!response.success) return response;

    const categories = [
      ...new Set(response.data.map((m) => m.category).filter(Boolean)),
    ].sort();
    return { success: true, data: categories };
  },
};
