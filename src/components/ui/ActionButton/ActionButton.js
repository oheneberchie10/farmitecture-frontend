import React from 'react';
import './ActionButton.css';

const ActionButton = ({ 
  icon, 
  onClick, 
  variant = 'default',
  size = 'base',
  tooltip = '',
  disabled = false,
  className = '',
  ...props 
}) => {
  const getVariantClass = (variant) => {
    switch (variant) {
      case 'edit':
        return 'action-btn--edit';
      case 'delete':
        return 'action-btn--delete';
      case 'view':
        return 'action-btn--view';
      case 'success':
        return 'action-btn--success';
      case 'warning':
        return 'action-btn--warning';
      case 'info':
        return 'action-btn--info';
      case 'primary':
        return 'action-btn--primary';
      default:
        return 'action-btn--default';
    }
  };

  const getSizeClass = (size) => {
    switch (size) {
      case 'sm':
        return 'action-btn--sm';
      case 'lg':
        return 'action-btn--lg';
      default:
        return 'action-btn--base';
    }
  };

  const buttonClasses = [
    'action-btn',
    getVariantClass(variant),
    getSizeClass(size),
    disabled ? 'action-btn--disabled' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      className={buttonClasses}
      onClick={onClick}
      disabled={disabled}
      title={tooltip}
      aria-label={tooltip}
      {...props}
    >
      <span className="action-btn__icon">
        {icon}
      </span>
    </button>
  );
};

export default ActionButton;