// src/services/inventoryService.js - Updated for Firebase
import { apiService } from "./api";

export const inventoryService = {
  // Get all products
  getAllProducts: async (limit = 20, startAfter = null, filters = {}) => {
    try {
      console.log("🛍️ Fetching products from Firebase...");

      const data = await apiService.get("/inventory");

      console.log(`✅ Loaded ${data.data.length} products from Firebase`);
      return data;
    } catch (error) {
      console.error("Error fetching products:", error);
      return { success: false, error: error.message };
    }
  },

  // Create new product (with BOM support)
  createProduct: async (productData) => {
    try {
      console.log("➕ Creating product:", productData.name);

      // Client-side validation
      const validation = inventoryService.validateProductData(productData);
      if (!validation.isValid) {
        return { success: false, error: validation.errors };
      }

      // Prepare the product data for Firebase
      const product = {
        ...productData,
        materials: productData.materials || [], // Ensure materials array exists
      };

      const data = await apiService.post("/inventory", product);

      console.log("✅ Product created successfully");
      if (product.materials.length > 0) {
        console.log(`🔧 BOM: ${product.materials.length} materials`);
      }

      return data;
    } catch (error) {
      console.error("Error creating product:", error);
      return { success: false, error: error.message };
    }
  },

  // Update product
  updateProduct: async (productId, productData) => {
    try {
      console.log("📝 Updating product:", productId);

      const validation = inventoryService.validateProductData(productData);
      if (!validation.isValid) {
        return { success: false, error: validation.errors };
      }

      const data = await apiService.put(`/inventory/${productId}`, productData);

      console.log("✅ Product updated successfully");
      return data;
    } catch (error) {
      console.error("Error updating product:", error);
      return { success: false, error: error.message };
    }
  },

  // Delete product
  deleteProduct: async (productId) => {
    try {
      console.log("🗑️ Deleting product:", productId);

      const data = await apiService.delete(`/inventory/${productId}`);

      console.log("✅ Product deleted successfully");
      return data;
    } catch (error) {
      console.error("Error deleting product:", error);
      return { success: false, error: error.message };
    }
  },

  // Get inventory statistics
  getInventoryStats: async () => {
    try {
      const data = await apiService.get("/inventory/stats");

      return data;
    } catch (error) {
      console.error("Error fetching inventory stats:", error);
      return { success: false, error: error.message };
    }
  },

  // Search products
  searchProducts: async (searchQuery) => {
    try {
      // Get all and filter client-side (can optimize later)
      const response = await inventoryService.getAllProducts();

      if (!response.success) {
        return response;
      }

      const filtered = response.data.filter(
        (product) =>
          product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category?.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return { success: true, data: filtered };
    } catch (error) {
      console.error("Error searching products:", error);
      return { success: false, error: error.message };
    }
  },

  // Validation helper (same as before)
  validateProductData: (productData) => {
    const errors = {};

    if (!productData.name || productData.name.trim() === "") {
      errors.name = "Product name is required";
    }

    if (!productData.sku || productData.sku.trim() === "") {
      errors.sku = "SKU is required";
    }

    if (productData.price !== undefined && productData.price !== "") {
      const price = parseFloat(productData.price);
      if (isNaN(price) || price < 0) {
        errors.price = "Price must be a valid positive number";
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  // Format product for display
  formatProductForDisplay: (product) => {
    return {
      ...product,
      formattedPrice: product.price
        ? `GHS ${product.price.toFixed(2)}`
        : "GHS 0.00",
      formattedCost: product.cost
        ? `GHS ${product.cost.toFixed(2)}`
        : "GHS 0.00",
      displayName: product.name || "Unnamed Product",
      displaySku: product.sku || "NO-SKU",
      displayCategory: product.category || "Uncategorized",
      displayUnit: product.unit || "pcs",
      stockStatus: inventoryService.getStockStatus(product),
      stockStatusColor: inventoryService.getStockStatusColor(product),
      hasBOM: product.materials && product.materials.length > 0,
      bomCount: product.materials ? product.materials.length : 0,
    };
  },

  // Get stock status text
  getStockStatus: (product) => {
    const stock = product.stockQuantity || 0;
    const threshold = product.lowStockThreshold || 10;

    if (stock === 0) return "Out of Stock";
    if (stock <= threshold) return "Low Stock";
    return "In Stock";
  },

  // Get stock status color
  getStockStatusColor: (product) => {
    const stock = product.stockQuantity || 0;
    const threshold = product.lowStockThreshold || 10;

    if (stock === 0) return "#ef4444"; // Red
    if (stock <= threshold) return "#f59e0b"; // Orange
    return "#10b981"; // Green
  },

  // Legacy methods that some components might still use
  getProductById: async (productId) => {
    const response = await inventoryService.getAllProducts();
    if (!response.success) return response;

    const product = response.data.find((p) => p.id === productId);
    return product
      ? { success: true, data: product }
      : { success: false, error: "Product not found" };
  },

  getCategories: async () => {
    const response = await inventoryService.getAllProducts();
    if (!response.success) return response;

    const categories = [
      ...new Set(response.data.map((p) => p.category).filter(Boolean)),
    ].sort();
    return { success: true, data: categories };
  },

  // Helper methods for BOM
  getMaterialsForProduct: (product) => {
    return product.materials || [];
  },

  addMaterialToProduct: (product, materialId, quantityPer) => {
    if (!product.materials) {
      product.materials = [];
    }

    // Check if material already exists
    const existingIndex = product.materials.findIndex(
      (m) => m.materialId === materialId
    );

    if (existingIndex >= 0) {
      // Update existing
      product.materials[existingIndex].quantityPer = quantityPer;
    } else {
      // Add new
      product.materials.push({
        materialId,
        quantityPer: quantityPer || 1,
        unit: "pcs",
      });
    }

    return product;
  },

  removeMaterialFromProduct: (product, materialId) => {
    if (!product.materials) return product;

    product.materials = product.materials.filter(
      (m) => m.materialId !== materialId
    );
    return product;
  },
};
