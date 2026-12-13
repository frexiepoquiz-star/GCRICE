
import { formatPeso, imageUrl } from '../utils/format.js'

export default function Cart({
  items,
  onClose,
  onUpdateQuantity,
  onRemove,
  onCheckout,
}) {
  const total = items.reduce((sum, item) => {
    const price = item.orderType === 'retail'
      ? item.product.pricePerKg
      : item.product.pricePerSack

    return sum + Number(price || 0) * Number(item.quantity)
  }, 0)

  const itemCount = items.reduce(
    (sum, item) => sum + Number(item.quantity),
    0
  )

  return (
    <div className="modal" onClick={onClose}>
      <div
        className="modal__panel cart__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal__close"
          onClick={onClose}
        >
          Close
        </button>

        <div className="modal__body">
          <h2 id="cart-title">Your Shopping Cart</h2>

          {items.length === 0 ? (
            <div className="empty">
              <h3>Your cart is empty</h3>
              <p>Add some rice products to get started.</p>
            </div>
          ) : (
            <>
              <p>{itemCount} total units in your cart</p>

              <div className="cart__items">
                {items.map(item => {
                  const product = item.product
                  const wholesale = item.orderType === 'wholesale'
                  const price = wholesale
                    ? product.pricePerSack
                    : product.pricePerKg

                  return (
                    <article
                      className="cart__item"
                      key={`${product.id}-${item.orderType}`}
                    >
                      <img
                        src={imageUrl(product.image)}
                        alt={product.name}
                      />

                      <div className="cart__item-info">
                        <strong>{product.name}</strong>
                        <small>
                          {wholesale ? 'Wholesale / sack' : 'Retail / kg'}
                        </small>
                        <small>{formatPeso(price)} per {wholesale ? 'sack' : 'kg'}</small>

                        <label>
                          Quantity
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={item.quantity}
                            onChange={e =>
                              onUpdateQuantity(
                                product.id,
                                item.orderType,
                                e.target.value
                              )
                            }
                          />
                        </label>

                        <strong>
                          {formatPeso(Number(price || 0) * Number(item.quantity))}
                        </strong>

                        <button
                          type="button"
                          className="cart__remove"
                          onClick={() =>
                            onRemove(product.id, item.orderType)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>

              <div className="cart__total">
                <span>Estimated total</span>
                <strong>{formatPeso(total)}</strong>
              </div>

              <button
                type="button"
                className="btn btn--green"
                onClick={onCheckout}
              >
                Proceed to checkout
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
