// src/pages/InventoryPage.js
import React from "react";
import ProductList from "../components/inventory/ProductList";

const InventoryPage = () => {
  return (
    <div className="inventory-page">
      <ProductList />
    </div>
  );
};

export default InventoryPage;
