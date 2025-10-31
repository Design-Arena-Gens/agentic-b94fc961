import PropTypes from 'prop-types';
import clsx from 'clsx';
import { ProductCard } from './ProductCard';
import './ChatMessage.css';

export function ChatMessage({
  message,
  onSaveProduct,
  onDislikeProduct,
  onTryOn,
  onViewProduct,
  wishlist
}) {
  const isAssistant = message.role === 'assistant';
  return (
    <div className={clsx('chat-row', isAssistant ? 'assistant' : 'user')}>
      <div className="avatar">{isAssistant ? '🧠' : '🧑‍💻'}</div>
      <div className="message-bubble">
        <p>{message.content}</p>
        {message.followUp && <p className="follow-up">{message.followUp}</p>}
        {message.products?.length ? (
          <div className="product-grid">
            {message.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSave={onSaveProduct}
                onDislike={onDislikeProduct}
                onTryOn={onTryOn}
                onView={onViewProduct}
                isWishlisted={wishlist.includes(product.id)}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

ChatMessage.propTypes = {
  message: PropTypes.object.isRequired,
  onSaveProduct: PropTypes.func.isRequired,
  onDislikeProduct: PropTypes.func.isRequired,
  onTryOn: PropTypes.func.isRequired,
  onViewProduct: PropTypes.func.isRequired,
  wishlist: PropTypes.arrayOf(PropTypes.string)
};

ChatMessage.defaultProps = {
  wishlist: []
};
