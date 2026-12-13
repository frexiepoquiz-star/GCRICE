
import { useEffect, useRef, useState } from 'react'
import { formatPeso, imageUrl, availabilityLabels } from '../utils/format.js'

export default function ProductModal({ product, onClose, onAddToCart }) {
  const closeRef = useRef(null)
  const [orderType, setOrderType] = useState('retail')
  const [quantity, setQuantity] = useState('1')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  const wholesale = orderType === 'wholesale'
  const price = wholesale ? product.pricePerSack : product.pricePerKg
  const unit = wholesale ? 'sack(s)' : 'kg'
  const stock = Number(product.stockKg || 0)
  const maxQuantity = wholesale
    ? Math.floor(stock / Number(product.sackWeightKg || 25))
    : stock

  const total = Number(price || 0) * Number(quantity || 0)

  function addItem() {
    const amount = Number(quantity)

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('Please enter a valid quantity.')
      return
    }

    if (wholesale && !Number.isInteger(amount)) {
      setMessage('Wholesale quantities must be whole sacks.')
      return
    }

    if (amount > maxQuantity) {
      setMessage(`Only ${maxQuantity} ${unit} available.`)
      return
    }

    if (!price || product.availability !== 'available') {
      setMessage('This product is currently unavailable.')
      return
    }

    onAddToCart(product, orderType, amount)
    onClose()
  }

  return (
    <div className="modal" onClick={onClose}>
      <div
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={e => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          className="modal__close"
          onClick={onClose}
        >
          Close
        </button>

        <div className="modal__media">
          <img
            src={imageUrl(product.image)}
            alt={product.name}
          />
        </div>

        <div className="modal__body">
          <h2 id="modal-title">{product.name}</h2>

          {product.category && (
            <p className="modal__category">{product.category}</p>
          )}

          <p className="modal__desc">
            {product.description || 'Description to be updated.'}
          </p>
{['out', 'unavailable'].includes(product.availability?.toLowerCase()) && (  <div className="product-unavailable-notice">
    <strong>Currently Unavailable</strong>
    <span>
      Sorry, this product is currently out of stock.
      Please check back soon!
    </span>
  </div>
)}
          <dl className="facts">
            <div>
              <dt>Retail price</dt>
              <dd>{formatPeso(product.pricePerKg)}/kg</dd>
            </div>

            <div>
              <dt>Wholesale price</dt>
              <dd>{formatPeso(product.pricePerSack)}/sack</dd>
            </div>

            <div>
              <dt>Sack weight</dt>
              <dd>{product.sackWeightKg || 25} kg</dd>
            </div>

            <div>
              <dt>Availability</dt>
              <dd>
                {availabilityLabels[product.availability] || product.availability}
              </dd>
            </div>

            <div>
              <dt>Available stock</dt>
              <dd>{stock.toLocaleString('en-PH')} kg</dd>
            </div>
          </dl>

          <div className="cart-product-form">
            <label>
              Order type
              <select
                value={orderType}
                onChange={e => {
                  setOrderType(e.target.value)
                  setMessage('')
                }}
              >
                <option value="retail">Retail — per kilogram</option>
                <option value="wholesale">Wholesale — per sack</option>
              </select>
            </label>

            <label>
              Quantity ({unit})
              <input
                type="number"
                min="1"
                max={maxQuantity}
                step={wholesale ? '1' : '0.01'}
                value={quantity}
                onChange={e => {
                  setQuantity(e.target.value)
                  setMessage('')
                }}
              />
            </label>

            <div className="cart-product-total">
              <span>Estimated subtotal</span>
              <strong>{formatPeso(total)}</strong>
            </div>

            {message && <p className="gcr-stock-error">{message}</p>}

            <button
              type="button"
              className="btn btn--green"
              onClick={addItem}
              disabled={
                product.availability !== 'available' ||
                !price ||
                maxQuantity <= 0
              }
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
