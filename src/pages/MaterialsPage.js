// src/pages/MaterialsPage.js
import React, { useState } from "react";
import MaterialsList from "../components/materials/MaterialsList";
import MaterialForm from "../components/materials/MaterialForm";

const MaterialsPage = () => {
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);

  const handleAddMaterial = () => {
    setEditingMaterial(null);
    setShowMaterialForm(true);
  };

  const handleEditMaterial = (material) => {
    setEditingMaterial(material);
    setShowMaterialForm(true);
  };

  const handleMaterialSaved = () => {
    setShowMaterialForm(false);
    setEditingMaterial(null);
  };

  const handleMaterialFormCancel = () => {
    setShowMaterialForm(false);
    setEditingMaterial(null);
  };

  return (
    <div className="materials-page">
      <MaterialsList
        onAddMaterial={handleAddMaterial}
        onEditMaterial={handleEditMaterial}
      />

      <MaterialForm
        material={editingMaterial}
        onSave={handleMaterialSaved}
        onCancel={handleMaterialFormCancel}
        isOpen={showMaterialForm}
      />
    </div>
  );
};

export default MaterialsPage;
