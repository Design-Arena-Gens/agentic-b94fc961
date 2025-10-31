import PropTypes from 'prop-types';
import './VirtualTryOnModal.css';

const BODY_TYPES = ['Classic', 'Athletic', 'Petite', 'Tall'];

export function VirtualTryOnModal({ product, onClose }) {
  if (!product) return null;

  return (
    <div className="tryon-overlay" role="dialog" aria-modal="true">
      <div className="tryon-container">
        <header>
          <h2>Virtual Try-On Preview</h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="tryon-grid">
          <div className="tryon-stage">
            <img src={product.thumbnail} alt={product.title} />
            <div className="stage-overlay">
              <p>Previewing: {product.title}</p>
              <span>Mocked overlay - integrate real API later.</span>
            </div>
          </div>
          <aside>
            <h3>Choose Avatar</h3>
            <ul>
              {BODY_TYPES.map((type) => (
                <li key={type}>
                  <label>
                    <input type="radio" name="avatar" defaultChecked={type === BODY_TYPES[0]} />
                    {type}
                  </label>
                </li>
              ))}
            </ul>
            <div className="tryon-details">
              <p>
                <strong>Material:</strong> {product.material}
              </p>
              <p>
                <strong>Available Sizes:</strong> {product.size.join(', ')}
              </p>
              <p>
                <strong>Notes:</strong> This is a simulated try-on experience. Plug in a real AR API
                to power live previews.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

VirtualTryOnModal.propTypes = {
  product: PropTypes.object,
  onClose: PropTypes.func.isRequired
};

VirtualTryOnModal.defaultProps = {
  product: null
};
