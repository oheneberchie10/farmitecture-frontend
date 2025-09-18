import React from 'react';
import './StatCard.css';

const StatCard = ({ 
  number, 
  label, 
  variant = 'primary',
  icon = null,
  trend = null,
  className = '',
  onClick = null
}) => {
  const formatNumber = (num) => {
    if (num === null || num === undefined) return '0';

    // If it's already a string (like product names), return it as-is
    if (typeof num === 'string') return num;

    // If it's not a number, return it as-is
    if (isNaN(num)) return num;

    const number = Number(num);

    if (number >= 1000000) {
      return (number / 1000000).toFixed(1) + 'M';
    } else if (number >= 1000) {
      return (number / 1000).toFixed(1) + 'K';
    }

    return number.toLocaleString();
  };

  const getVariantClass = (variant) => {
    switch (variant) {
      case 'success':
        return 'stat-card--success';
      case 'warning':
        return 'stat-card--warning';
      case 'error':
        return 'stat-card--error';
      case 'info':
        return 'stat-card--info';
      case 'secondary':
        return 'stat-card--secondary';
      default:
        return 'stat-card--primary';
    }
  };

  const getTrendClass = (trend) => {
    if (!trend) return '';
    return trend.direction === 'up' ? 'stat-card__trend--up' : 'stat-card__trend--down';
  };

  const cardClasses = [
    'stat-card',
    getVariantClass(variant),
    onClick ? 'stat-card--clickable' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={cardClasses}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="stat-card__content">
        {icon && (
          <div className="stat-card__icon">
            {icon}
          </div>
        )}
        
        <div className="stat-card__main">
          <div className="stat-card__number">
            {formatNumber(number)}
          </div>
          <div className="stat-card__label">
            {label}
          </div>
        </div>

        {trend && (
          <div className={`stat-card__trend ${getTrendClass(trend)}`}>
            <span className="stat-card__trend-icon">
              {trend.direction === 'up' ? '+' : '-'}
            </span>
            <span className="stat-card__trend-value">
              {trend.value}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;