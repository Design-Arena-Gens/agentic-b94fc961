import PropTypes from 'prop-types';
import './ChatInput.css';

export function ChatInput({ value, onChange, onSubmit, isLoading }) {
  return (
    <form
      className="chat-input"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input
        type="text"
        placeholder="Ask for products, e.g. “red khaadi kurta for men under ₹3000”"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={isLoading}
      />
      <button type="submit" disabled={isLoading || !value.trim()}>
        {isLoading ? 'Thinking…' : 'Send'}
      </button>
    </form>
  );
}

ChatInput.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isLoading: PropTypes.bool
};

ChatInput.defaultProps = {
  isLoading: false
};
