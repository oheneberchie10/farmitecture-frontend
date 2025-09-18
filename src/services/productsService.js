// src/services/productsService.js

const STORAGE_KEY = "farmitecture_products";

export const productsService = {
  // Get all products from localStorage
  getAllProducts: async (limit = 20, startAfter = null, filters = {}) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      let products = stored ? JSON.parse(stored) : [];

      // Apply filters if provided
      if (filters.category) {
        products = products.filter((p) =>
          p.category?.toLowerCase().includes(filters.category.toLowerCase())
        );
      }

      if (filters.status) {
        products = products.filter((p) => p.status === filters.status);
      }

      return {
        success: true,
        data: products.slice(0, limit),
      };
    } catch (error) {
      console.error("Error fetching products:", error);
      return { success: false, error: error.message };
    }
  },

  // Get product by ID
  getProductById: async (productId) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];
      const product = products.find((p) => p.id === productId);

      if (product) {
        return { success: true, data: product };
      } else {
        return { success: false, error: "Product not found" };
      }
    } catch (error) {
      console.error("Error fetching product:", error);
      return { success: false, error: error.message };
    }
  },

  // Create new product
  createProduct: async (productData) => {
    try {
      const validation = productsService.validateProductData(productData);
      if (!validation.isValid) {
        return { success: false, error: validation.errors };
      }

      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];

      // Check if SKU already exists
      const existingProduct = products.find((p) => p.sku === productData.sku);
      if (existingProduct) {
        return { success: false, error: "SKU already exists" };
      }

      const newProduct = {
        ...productData,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      products.push(newProduct);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));

      return { success: true, data: newProduct };
    } catch (error) {
      console.error("Error creating product:", error);
      return { success: false, error: error.message };
    }
  },

  // Update product
  updateProduct: async (productId, productData) => {
    try {
      const validation = productsService.validateProductData(productData);
      if (!validation.isValid) {
        return { success: false, error: validation.errors };
      }

      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];
      const productIndex = products.findIndex((p) => p.id === productId);

      if (productIndex === -1) {
        return { success: false, error: "Product not found" };
      }

      // Check if SKU already exists (excluding current product)
      const existingProduct = products.find(
        (p) => p.sku === productData.sku && p.id !== productId
      );
      if (existingProduct) {
        return { success: false, error: "SKU already exists" };
      }

      const updatedProduct = {
        ...products[productIndex],
        ...productData,
        id: productId, // Keep original ID
        updatedAt: new Date().toISOString(),
      };

      products[productIndex] = updatedProduct;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));

      return { success: true, data: updatedProduct };
    } catch (error) {
      console.error("Error updating product:", error);
      return { success: false, error: error.message };
    }
  },

  // Delete product
  deleteProduct: async (productId) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];
      const filteredProducts = products.filter((p) => p.id !== productId);

      if (filteredProducts.length === products.length) {
        return { success: false, error: "Product not found" };
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredProducts));
      return { success: true, message: "Product deleted successfully" };
    } catch (error) {
      console.error("Error deleting product:", error);
      return { success: false, error: error.message };
    }
  },

  // Calculate production capacity for a product based on available materials
  calculateProductionCapacity: (product, availableMaterials) => {
    if (!product.materials || product.materials.length === 0) {
      return { maxProduction: 0, bottlenecks: ["No materials defined"] };
    }

    let maxProduction = Infinity;
    let bottlenecks = [];

    product.materials.forEach((requiredMaterial) => {
      const availableMaterial = availableMaterials.find(
        (m) => m.id === requiredMaterial.materialId
      );

      if (!availableMaterial) {
        bottlenecks.push(`${requiredMaterial.materialId} (not found)`);
        maxProduction = 0;
        return;
      }

      if (requiredMaterial.quantityPer > 0) {
        const possibleUnits = Math.floor(
          (availableMaterial.stockQuantity || 0) / requiredMaterial.quantityPer
        );

        if (possibleUnits < maxProduction) {
          maxProduction = possibleUnits;
        }

        if (possibleUnits === 0) {
          bottlenecks.push(availableMaterial.name);
        }
      }
    });

    return {
      maxProduction:
        maxProduction === Infinity ? 0 : Math.max(0, maxProduction),
      bottlenecks,
    };
  },

  // Calculate procurement needs to meet optimal stock levels
  calculateProcurementNeeds: async (productId, availableMaterials) => {
    try {
      const productResponse = await productsService.getProductById(productId);
      if (!productResponse.success) {
        return { success: false, error: "Product not found" };
      }

      const product = productResponse.data;
      const currentCapacity = productsService.calculateProductionCapacity(
        product,
        availableMaterials
      );
      const shortfall = Math.max(
        0,
        (product.optimalStockLevel || 0) - currentCapacity.maxProduction
      );

      if (shortfall === 0) {
        return {
          success: true,
          data: {
            shortfall: 0,
            procurementNeeded: [],
            message: "Current materials can meet optimal stock level",
          },
        };
      }

      // Calculate additional materials needed
      const procurementNeeded = [];

      if (product.materials) {
        product.materials.forEach((requiredMaterial) => {
          const totalNeeded =
            requiredMaterial.quantityPer * (product.optimalStockLevel || 0);
          const availableMaterial = availableMaterials.find(
            (m) => m.id === requiredMaterial.materialId
          );
          const currentStock = availableMaterial
            ? availableMaterial.stockQuantity || 0
            : 0;
          const additionalNeeded = Math.max(0, totalNeeded - currentStock);

          if (additionalNeeded > 0) {
            procurementNeeded.push({
              materialId: requiredMaterial.materialId,
              materialName: availableMaterial
                ? availableMaterial.name
                : "Unknown Material",
              currentStock,
              totalNeeded,
              additionalNeeded,
              unitCost: availableMaterial ? availableMaterial.cost || 0 : 0,
              totalCost:
                additionalNeeded *
                (availableMaterial ? availableMaterial.cost || 0 : 0),
            });
          }
        });
      }

      return {
        success: true,
        data: {
          shortfall,
          procurementNeeded,
          totalCost: procurementNeeded.reduce(
            (sum, item) => sum + item.totalCost,
            0
          ),
        },
      };
    } catch (error) {
      console.error("Error calculating procurement needs:", error);
      return { success: false, error: error.message };
    }
  },

  // Get products statistics
  getInventoryStats: async () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];

      const stats = {
        totalProducts: products.length,
        activeProducts: products.filter((p) => p.status === "active").length,
        inactiveProducts: products.filter((p) => p.status === "inactive")
          .length,
        averageOptimalStock:
          products.length > 0
            ? products.reduce((sum, p) => sum + (p.optimalStockLevel || 0), 0) /
              products.length
            : 0,
        totalOptimalValue: products.reduce(
          (total, p) => total + (p.optimalStockLevel || 0) * (p.price || 0),
          0
        ),
      };

      return { success: true, data: stats };
    } catch (error) {
      console.error("Error fetching inventory stats:", error);
      return { success: false, error: error.message };
    }
  },

  // Search products
  searchProducts: async (searchQuery) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];

      const filtered = products.filter(
        (product) =>
          product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );

      return { success: true, data: filtered };
    } catch (error) {
      console.error("Error searching products:", error);
      return { success: false, error: error.message };
    }
  },

  // Get all categories
  getCategories: async () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const products = stored ? JSON.parse(stored) : [];

      const categories = [
        ...new Set(products.map((p) => p.category).filter(Boolean)),
      ].sort();

      return { success: true, data: categories };
    } catch (error) {
      console.error("Error fetching categories:", error);
      return { success: false, error: error.message };
    }
  },

  // Validation helper
  validateProductData: (productData) => {
    const errors = {};

    if (!productData.name?.trim()) {
      errors.name = "Product name is required";
    }

    if (!productData.sku?.trim()) {
      errors.sku = "SKU is required";
    }

    if (productData.price !== undefined && productData.price !== "") {
      const price = parseFloat(productData.price);
      if (isNaN(price) || price < 0) {
        errors.price = "Price must be a valid positive number";
      }
    }

    if (productData.cost !== undefined && productData.cost !== "") {
      const cost = parseFloat(productData.cost);
      if (isNaN(cost) || cost < 0) {
        errors.cost = "Cost must be a valid positive number";
      }
    }

    if (
      productData.optimalStockLevel !== undefined &&
      productData.optimalStockLevel !== ""
    ) {
      const optimal = parseInt(productData.optimalStockLevel);
      if (isNaN(optimal) || optimal < 0) {
        errors.optimalStockLevel =
          "Optimal stock level must be a valid positive number";
      }
    }

    if (
      productData.lowStockThreshold !== undefined &&
      productData.lowStockThreshold !== ""
    ) {
      const threshold = parseInt(productData.lowStockThreshold);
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

  // Format product for display
  formatProductForDisplay: (product) => {
    return {
      ...product,
      formattedPrice: product.price ? `$${product.price.toFixed(2)}` : "$0.00",
      formattedCost: product.cost ? `$${product.cost.toFixed(2)}` : "$0.00",
      formattedCreatedAt: product.createdAt
        ? new Date(product.createdAt).toLocaleDateString()
        : "",
      formattedUpdatedAt: product.updatedAt
        ? new Date(product.updatedAt).toLocaleDateString()
        : "",
      displayName: product.name || "Unnamed Product",
      displaySku: product.sku || "NO-SKU",
      displayCategory: product.category || "Uncategorized",
      displaySupplier: product.supplier || "No supplier",
      displayUnit: product.unit || "pcs",
      optimalValue: (product.optimalStockLevel || 0) * (product.price || 0),
      formattedOptimalValue: `$${(
        (product.optimalStockLevel || 0) * (product.price || 0)
      ).toFixed(2)}`,
    };
  },
};
