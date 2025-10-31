import PropTypes from 'prop-types';
import './WishlistPanel.css';

export function WishlistPanel({ wishlist, onRemove, onCheckout }) {
  return (
    <aside className="wishlist-panel">
      <header>
        <h3>Saved Looks</h3>
        <span>{wishlist.length} items</span>
      </header>
      <div className="wishlist-items">
        {wishlist.length === 0 ? (
          <p className="empty-state">Your saved pieces will appear here.</p>
        ) : (
          wishlist.map((item) => (
            <div key={item.id} className="wishlist-item">
              <img src={item.thumbnail} alt={item.title} />
              <div>
                <strong>{item.title}</strong>
                <p>{item.brand}</p>
                <span>₹{item.price.toLocaleString('en-IN')}</span>
                <div className="wishlist-buttons">
                  <button type="button" onClick={() => onCheckout(item)}>
                    Checkout
                  </button>
                  <button type="button" onClick={() => onRemove(item.id)}>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

WishlistPanel.propTypes = {
  wishlist: PropTypes.arrayOf(PropTypes.object).isRequired,
  onRemove: PropTypes.func.isRequired,
  onCheckout: PropTypes.func.isRequired
};
