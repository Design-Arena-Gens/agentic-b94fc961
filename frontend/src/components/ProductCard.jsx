import PropTypes from 'prop-types';
import { Heart, ThumbsDown, Eye, ShoppingCart } from 'lucide-react';
import './ProductCard.css';

export function ProductCard({
  product,
  onSave,
  onDislike,
  onTryOn,
  onView,
  isWishlisted
}) {
  return (
    <div className="product-card">
      <div
        className="product-thumb"
        style={{ backgroundImage: `url(${product.thumbnail})` }}
        role="img"
        aria-label={product.title}
      />
      <div className="product-content">
        <span className="product-brand">{product.brand}</span>
        <h3 className="product-title">{product.title}</h3>
        <p className="product-meta">
          <strong>Color:</strong> {product.color} • <strong>Material:</strong> {product.material}
        </p>
        <p className="product-meta">
          <strong>Sizes:</strong> {product.size.join(', ')}
        </p>
        <p className="product-price">₹{product.price.toLocaleString('en-IN')}</p>
      </div>
      <div className="product-actions">
        <button type="button" className="outline" onClick={() => onView(product)}>
          <ShoppingCart size={18} />
          View Product
        </button>
        <div className="secondary-actions">
          <button type="button" onClick={() => onTryOn(product)}>
            <Eye size={18} />
            Try On
          </button>
          <button
            type="button"
            className={isWishlisted ? 'active' : ''}
            onClick={() => onSave(product)}
            disabled={isWishlisted}
          >
            <Heart size={18} />
            {isWishlisted ? 'Saved' : 'Save'}
          </button>
          <button type="button" className="danger" onClick={() => onDislike(product)}>
            <ThumbsDown size={18} />
            Dislike
          </button>
        </div>
      </div>
    </div>
  );
}

ProductCard.propTypes = {
  product: PropTypes.object.isRequired,
  onSave: PropTypes.func.isRequired,
  onDislike: PropTypes.func.isRequired,
  onTryOn: PropTypes.func.isRequired,
  onView: PropTypes.func.isRequired,
  isWishlisted: PropTypes.bool
};

ProductCard.defaultProps = {
  isWishlisted: false
};
