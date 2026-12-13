
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { formatPeso } from '../utils/format.js'

export default function OrderCheckout({ items, onBack, onSuccess }) {
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    fulfillment: 'pickup',
    address: '',
    notes: '',
  })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [loyaltyLoading, setLoyaltyLoading] = useState(true)
  const [loyalty, setLoyalty] = useState(null)
  const [loyaltyError, setLoyaltyError] = useState('')
  const [pointsToRedeem, setPointsToRedeem] = useState(0)

  const total = items.reduce((sum, item) => {
    const price = item.orderType === 'retail'
      ? item.product.pricePerKg
      : item.product.pricePerSack

    return sum + Number(price || 0) * Number(item.quantity)
  }, 0)

  const maxRedeemablePoints = loyalty
    ? Math.min(
        Math.floor(loyalty.availablePoints / 50) * 50,
        Math.floor(total / 20) * 50
      )
    : 0

  const loyaltyDiscount = (pointsToRedeem / 50) * 20
  const finalTotal = Math.max(0, total - loyaltyDiscount)

  useEffect(() => {
    let active = true

    async function loadLoyaltyPoints() {
      setLoyaltyLoading(true)
      setLoyaltyError('')

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (!active) return

      if (authError) {
        setLoyaltyError('Unable to check your loyalty account.')
        setLoyaltyLoading(false)
        return
      }

      if (!user) {
        setLoyalty(null)
        setLoyaltyLoading(false)
        return
      }

      const { data: customerData, error: customerError } =
        await supabase
          .from('customers')
          .select('id, points_balance')
          .eq('auth_user_id', user.id)
          .maybeSingle()

      if (!active) return

      if (customerError) {
        setLoyaltyError('Unable to load your loyalty points.')
        setLoyaltyLoading(false)
        return
      }

      if (!customerData) {
        setLoyalty(null)
        setLoyaltyLoading(false)
        return
      }

      const { data: activeOrders, error: ordersError } =
        await supabase
          .from('customer_orders')
          .select('points_redeemed')
          .eq('customer_id', customerData.id)
          .in('status', [
            'pending',
            'confirmed',
            'preparing',
            'ready',
          ])

      if (!active) return

      if (ordersError) {
        setLoyaltyError(
          'Unable to check points reserved by your active orders. Redemption is temporarily unavailable.'
        )
        setLoyaltyLoading(false)
        return
      }

      const reservedPoints = (activeOrders || []).reduce(
        (sum, order) => sum + Number(order.points_redeemed || 0),
        0
      )

      const balance = Number(customerData.points_balance || 0)

      setLoyalty({
        customerId: customerData.id,
        availablePoints: Math.max(0, balance - reservedPoints),
      })

      setLoyaltyLoading(false)
    }

    loadLoyaltyPoints()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (pointsToRedeem > maxRedeemablePoints) {
      setPointsToRedeem(maxRedeemablePoints)
    }
  }, [pointsToRedeem, maxRedeemablePoints])

  function update(field, value) {
    setCustomer(previous => ({ ...previous, [field]: value }))
  }

  async function submitOrder(e) {
    e.preventDefault()
    setError('')

    if (items.length === 0) {
      setError('Your cart is empty.')
      return
    }

    if (customer.fulfillment === 'delivery' && !customer.address.trim()) {
      setError('Please enter your delivery address.')
      return
    }

    if (loyaltyLoading) {
      setError('Please wait while we check your loyalty points.')
      return
    }

    if (pointsToRedeem > maxRedeemablePoints) {
      setError('Your selected redemption exceeds your available points.')
      return
    }

    const orderItems = items.map(item => {
      const product = item.product
      const wholesale = item.orderType === 'wholesale'
      const price = Number(
        wholesale ? product.pricePerSack : product.pricePerKg
      )

      return {
        product_id: product.id,
        product_name: product.name,
        order_type: item.orderType,
        quantity: Number(item.quantity),
        quantity_kg: wholesale
          ? Number(item.quantity) * Number(product.sackWeightKg || 25)
          : Number(item.quantity),
        unit_price: price,
        line_total: price * Number(item.quantity),
      }
    })

    setSaving(true)

    try {
      const { data, error: submitError } = await supabase.rpc(
        'submit_customer_order',
        {
          p_customer_name: customer.name.trim(),
          p_customer_phone: customer.phone.trim(),
          p_fulfillment_method: customer.fulfillment,
          p_delivery_address:
            customer.fulfillment === 'delivery'
              ? customer.address.trim()
              : null,
          p_customer_notes: customer.notes.trim() || null,
          p_items: orderItems,
          p_customer_email: customer.email.trim() || null,
          p_points_to_redeem: pointsToRedeem,
        }
      )

      if (submitError) {
        setError(submitError.message)
        return
      }

      onSuccess(data)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal" onClick={onBack}>
      <div
        className="modal__panel checkout__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal__close"
          onClick={onBack}
        >
          Close
        </button>

        <div className="modal__body">
          <h2 id="checkout-title">Customer Checkout</h2>
          <p>Enter your details to submit your rice order.</p>

          <div className="checkout__summary">
            <h3>Order Summary</h3>

            {items.map(item => (
              <div
                className="checkout__item"
                key={`${item.product.id}-${item.orderType}`}
              >
                <span>
                  {item.product.name}
                  <small>
                    {item.orderType === 'wholesale'
                      ? `${item.quantity} sack(s)`
                      : `${item.quantity} kg`}
                  </small>
                </span>

                <strong>
                  {formatPeso(
                    Number(
                      item.orderType === 'retail'
                        ? item.product.pricePerKg
                        : item.product.pricePerSack
                    ) * Number(item.quantity)
                  )}
                </strong>
              </div>
            ))}

            <div className="cart__total">
              <span>Subtotal</span>
              <strong>{formatPeso(total)}</strong>
            </div>

            {loyaltyLoading && (
              <p>Checking your loyalty points...</p>
            )}

            {loyalty && !loyaltyLoading && (
              <div className="checkout__loyalty">
                <h3>GCRICE Loyalty Rewards</h3>

                <p>
                  Available points:{' '}
                  <strong>{loyalty.availablePoints} points</strong>
                </p>

                <label>
                  Redeem loyalty points
                  <select
                    value={pointsToRedeem}
                    onChange={e =>
                      setPointsToRedeem(Number(e.target.value))
                    }
                    disabled={maxRedeemablePoints < 50 || saving}
                  >
                    <option value={0}>Don't redeem points</option>

                    {Array.from(
                      { length: maxRedeemablePoints / 50 },
                      (_, index) => (index + 1) * 50
                    ).map(points => (
                      <option key={points} value={points}>
                        {points} points - ₱{(points / 50) * 20} discount
                      </option>
                    ))}
                  </select>
                </label>

                <small>
                  Every 50 points gives you a ₱20 discount.
                </small>

                {maxRedeemablePoints < 50 && (
                  <small>
                    You need at least 50 available points and a ₱20 eligible order to redeem.
                  </small>
                )}
              </div>
            )}

            {loyaltyError && (
              <p className="gcr-stock-error">{loyaltyError}</p>
            )}

            {pointsToRedeem > 0 && (
              <div className="checkout__item">
                <span>Loyalty discount</span>
                <strong>-{formatPeso(loyaltyDiscount)}</strong>
              </div>
            )}

            <div className="cart__total">
              <span>Total to pay</span>
              <strong>{formatPeso(finalTotal)}</strong>
            </div>
          </div>

          <form className="checkout__form" onSubmit={submitOrder}>
            <label>
              Full name *
              <input
                value={customer.name}
                onChange={e => update('name', e.target.value)}
                required
                maxLength="120"
                placeholder="Enter your full name"
              />
            </label>

            <label>
              Contact number *
              <input
                type="tel"
                value={customer.phone}
                onChange={e => update('phone', e.target.value)}
                required
                maxLength="30"
                placeholder="Enter your phone number"
              />
            </label>

            <label>
              Email address (optional)
              <input
                type="email"
                value={customer.email}
                onChange={e => update('email', e.target.value)}
                maxLength="254"
                placeholder="Enter your email"
              />
            </label>

            <label>
              Fulfillment method *
              <select
                value={customer.fulfillment}
                onChange={e => update('fulfillment', e.target.value)}
              >
                <option value="pickup">Store pickup</option>
                <option value="delivery">Delivery</option>
              </select>
            </label>

            {customer.fulfillment === 'delivery' && (
              <label>
                Delivery address *
                <textarea
                  value={customer.address}
                  onChange={e => update('address', e.target.value)}
                  required
                  rows="3"
                  placeholder="Enter your complete delivery address"
                />
              </label>
            )}

            <label>
              Order notes (optional)
              <textarea
                value={customer.notes}
                onChange={e => update('notes', e.target.value)}
                rows="3"
                placeholder="Additional instructions"
              />
            </label>

            {error && <p className="gcr-stock-error">{error}</p>}

            <button
              type="submit"
              className="btn btn--green"
              disabled={saving || items.length === 0 || loyaltyLoading}
            >
              {saving ? 'Submitting order...' : 'Submit Order'}
            </button>

            <button
              type="button"
              className="btn"
              onClick={onBack}
              disabled={saving}
            >
              Back to Cart
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
