import React from 'react';
import './Button.css';

const Button = ({ 
  children, 
  variant = 'primary',
  size = 'base',
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
  icon = null,
  iconPosition = 'left',
  ...props
}) => {
  const getVariantClass = (variant) => {
    switch (variant) {
      case 'secondary':
        return 'btn--secondary';
      case 'success':
        return 'btn--success';
      case 'warning':
        return 'btn--warning';
      case 'error':
      case 'danger':
        return 'btn--error';
      case 'info':
        return 'btn--info';
      case 'ghost':
        return 'btn--ghost';
      case 'outline':
        return 'btn--outline';
      default:
        return 'btn--primary';
    }
  };

  const getSizeClass = (size) => {
    switch (size) {
      case 'sm':
        return 'btn--sm';
      case 'lg':
        return 'btn--lg';
      default:
        return 'btn--base';
    }
  };

  const buttonClasses = [
    'btn',
    getVariantClass(variant),
    getSizeClass(size),
    disabled ? 'btn--disabled' : '',
    loading ? 'btn--loading' : '',
    className
  ].filter(Boolean).join(' ');

  const renderIcon = () => {
    if (loading) {
      return <span className="btn__spinner"></span>;
    }
    return icon;
  };

  const renderContent = () => {
    if (loading && !children) {
      return 'Loading...';
    }

    if (!icon) {
      return children;
    }

    if (iconPosition === 'right') {
      return (
        <>
          <span>{children}</span>
          <span className="btn__icon btn__icon--right">{renderIcon()}</span>
        </>
      );
    }

    return (
      <>
        <span className="btn__icon btn__icon--left">{renderIcon()}</span>
        <span>{children}</span>
      </>
    );
  };

  return (
    <button
      type={type}
      className={buttonClasses}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {renderContent()}
    </button>
  );
};

export default Button;