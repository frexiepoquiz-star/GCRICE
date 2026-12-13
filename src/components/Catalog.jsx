
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { formatPeso } from '../utils/format.js'
import ProductCard from './ProductCard.jsx'
import ProductModal from './ProductModal.jsx'
import Cart from './Cart.jsx'
import OrderCheckout from './OrderCheckout.jsx'

function byPrice(dir) {
  return (a, b) => {
    if (a.pricePerKg == null && b.pricePerKg == null) return 0
    if (a.pricePerKg == null) return 1
    if (b.pricePerKg == null) return -1
    return dir * (a.pricePerKg - b.pricePerKg)
  }
}

export default function Catalog({ reorderRequest, onReorderComplete }) {
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('name')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [cartItems, setCartItems] = useState([])
  const [showCart, setShowCart] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [orderConfirmation, setOrderConfirmation] = useState(null)

  useEffect(() => {
    async function loadProducts() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('id', { ascending: true })

      if (error) {
        console.error('Product loading error:', error)
        setError('Unable to load products. Please try again later.')
        setProducts([])
      } else {
        const formattedProducts = (data || []).map(p => ({
          id: p.id,
          name: p.name,
          description: p.description || '',
          category: p.category || null,
          image: p.image || null,
          pricePerKg: p.retail_price == null ? null : Number(p.retail_price),
          pricePerSack: p.wholesale_price == null ? null : Number(p.wholesale_price),
          sackWeightKg: p.sack_weight_kg == null ? null : Number(p.sack_weight_kg),
          stockKg: Number(p.stock_kg || 0),
          availability: p.availability || 'available',
          isSample: false,
        }))

        setProducts(formattedProducts)
      }

      setLoading(false)
    }

    loadProducts()
  }, [])

useEffect(() => {
  if (!reorderRequest || loading) return

  const unavailable = []
  const added = []

  setCartItems(previous => {
    const next = [...previous]

    reorderRequest.items.forEach(item => {
      const product = products.find(
        p => String(p.id) === String(item.product_id)
      )

      const orderType = item.order_type
      const quantity = Number(item.quantity)

      if (
        !product ||
        product.availability !== 'available' ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !['retail', 'wholesale'].includes(orderType) ||
        (orderType === 'wholesale' && !Number.isInteger(quantity))
      ) {
        unavailable.push(item.product_name || 'Unknown product')
        return
      }

      const price = orderType === 'retail'
        ? product.pricePerKg
        : product.pricePerSack

      if (price == null || Number(price) <= 0) {
        unavailable.push(product.name)
        return
      }

      const sackWeight = Number(product.sackWeightKg || 25)
      const requestedKg = quantity * (
        orderType === 'wholesale' ? sackWeight : 1
      )

      const alreadyInCartKg = next
        .filter(row => String(row.product.id) === String(product.id))
        .reduce((sum, row) => {
          const rowKg = row.orderType === 'wholesale'
            ? Number(row.quantity) * sackWeight
            : Number(row.quantity)

          return sum + rowKg
        }, 0)

      if (alreadyInCartKg + requestedKg > Number(product.stockKg || 0)) {
        unavailable.push(product.name)
        return
      }

      const existingIndex = next.findIndex(
        row =>
          String(row.product.id) === String(product.id) &&
          row.orderType === orderType
      )

      if (existingIndex >= 0) {
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: Number(next[existingIndex].quantity) + quantity,
        }
      } else {
        next.push({ product, orderType, quantity })
      }

      added.push(product.name)
    })

    return next
  })

  setShowCheckout(false)
  setShowCart(true)

  if (added.length > 0) {
    alert(
      `Reorder successful!\n\nAdded ${added.length} product item(s) to your cart.` +
      (unavailable.length
        ? `\n\nNot added because unavailable or insufficient stock:\n${unavailable.join(', ')}`
        : '')
    )
  } else {
    alert(
      `No products were added. Please check availability and stock.\n\n${unavailable.join(', ')}`
    )
  }

  onReorderComplete?.()
}, [reorderRequest, loading, products, onReorderComplete])

  const categories = useMemo(
    () => [...new Set(products.map(p => p.category).filter(Boolean))],
    [products]
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()

    const list = products.filter(
      p =>
        (category === 'All' || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q))
    )

    const sorters = {
      name: (a, b) => a.name.localeCompare(b.name),
      'price-asc': byPrice(1),
      'price-desc': byPrice(-1),
    }

    return [...list].sort(sorters[sort])
  }, [products, query, category, sort])

  const cartCount = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity),
    0
  )

  const cartTotal = cartItems.reduce((sum, item) => {
    const price = item.orderType === 'retail'
      ? item.product.pricePerKg
      : item.product.pricePerSack

    return sum + Number(price || 0) * Number(item.quantity)
  }, 0)

  function addToCart(product, orderType, quantity) {
    const wholesale = orderType === 'wholesale'
    const requestedKg = wholesale
      ? quantity * Number(product.sackWeightKg || 25)
      : quantity

    const existing = cartItems.find(
      item =>
        Number(item.product.id) === Number(product.id) &&
        item.orderType === orderType
    )

    const alreadyInCartKg = existing
      ? Number(existing.quantity) * (
          wholesale ? Number(product.sackWeightKg || 25) : 1
        )
      : 0

    if (alreadyInCartKg + requestedKg > Number(product.stockKg || 0)) {
      alert(`Not enough stock for ${product.name}.`)
      return
    }

    setCartItems(previous => {
      const found = previous.find(
        item =>
          Number(item.product.id) === Number(product.id) &&
          item.orderType === orderType
      )

      if (found) {
        return previous.map(item =>
          Number(item.product.id) === Number(product.id) &&
          item.orderType === orderType
            ? { ...item, quantity: Number(item.quantity) + quantity }
            : item
        )
      }

      return [...previous, { product, orderType, quantity }]
    })

    setSelected(null)
  }

  function updateCartQuantity(productId, orderType, value) {
    const quantity = Number(value)

    if (!Number.isFinite(quantity) || quantity <= 0) return

    if (orderType === 'wholesale' && !Number.isInteger(quantity)) {
      alert('Wholesale quantities must be whole sacks.')
      return
    }

    const product = products.find(
      p => Number(p.id) === Number(productId)
    )

    if (!product) return

    const wholesale = orderType === 'wholesale'
    const neededKg = quantity * (
      wholesale ? Number(product.sackWeightKg || 25) : 1
    )

    const otherItemsKg = cartItems
      .filter(item => Number(item.product.id) === Number(productId))
      .filter(item => item.orderType !== orderType)
      .reduce((sum, item) => {
        const itemKg = item.orderType === 'wholesale'
          ? Number(item.quantity) * Number(product.sackWeightKg || 25)
          : Number(item.quantity)

        return sum + itemKg
      }, 0)

    if (neededKg + otherItemsKg > Number(product.stockKg || 0)) {
      alert(`Only ${product.stockKg} kg is available for ${product.name}.`)
      return
    }

    setCartItems(previous =>
      previous.map(item =>
        Number(item.product.id) === Number(productId) &&
        item.orderType === orderType
          ? { ...item, quantity }
          : item
      )
    )
  }

  function removeFromCart(productId, orderType) {
    setCartItems(previous =>
      previous.filter(
        item =>
          !(
            Number(item.product.id) === Number(productId) &&
            item.orderType === orderType
          )
      )
    )
  }

  function reset() {
    setQuery('')
    setCategory('All')
  }

  function handleOrderSuccess(data) {
    setCartItems([])
    setShowCheckout(false)
    setShowCart(false)
    setOrderConfirmation(data)
  }

  return (
    <section id="products" className="section">
      <div className="container">
        <div className="section__head">
          <h2>Our Rice Products</h2>
          <p>Browse our rice varieties, compare prices, and add your choices to your shopping cart.</p>
        </div>

        <div className="cart-toolbar">
          <button
            type="button"
            className="btn btn--green"
            onClick={() => setShowCart(true)}
          >
            🛒 View Cart ({cartCount}) · {formatPeso(cartTotal)}
          </button>
        </div>

        <div className="toolbar">
          <div className="field field--search">
            <label htmlFor="search">Search rice</label>
            <input
              id="search"
              type="search"
              placeholder="Type a rice name"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <div className="field field--sort">
            <label htmlFor="sort">Sort by</label>
            <select
              id="sort"
              value={sort}
              onChange={e => setSort(e.target.value)}
            >
              <option value="name">Name (A to Z)</option>
              <option value="price-asc">Price (low to high)</option>
              <option value="price-desc">Price (high to low)</option>
            </select>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="chips" role="group" aria-label="Filter by category">
            {['All', ...categories].map(c => (
              <button
                key={c}
                type="button"
                className={`chip${category === c ? ' chip--active' : ''}`}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="empty">
            <h3>Loading rice products...</h3>
            <p>Please wait a moment.</p>
          </div>
        ) : error ? (
          <div className="empty">
            <h3>Products could not be loaded</h3>
            <p>{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="empty">
            <h3>No products yet</h3>
            <p>Your products will appear here once they are available in the database.</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            <h3>No rice matches your search</h3>
            <p>Check the spelling or try a shorter name.</p>
            <button type="button" className="btn btn--green" onClick={reset}>
              Clear search and filters
            </button>
          </div>
        ) : (
          <>
            <p className="count" aria-live="polite">
              Showing {visible.length} of {products.length}{' '}
              {products.length === 1 ? 'product' : 'products'}
            </p>

            <ul className="grid">
              {visible.map(p => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onSelect={setSelected}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      {selected && (
        <ProductModal
          product={selected}
          onClose={() => setSelected(null)}
          onAddToCart={addToCart}
        />
      )}

      {showCart && (
        <Cart
          items={cartItems}
          onClose={() => setShowCart(false)}
          onUpdateQuantity={updateCartQuantity}
          onRemove={removeFromCart}
          onCheckout={() => {
            setShowCart(false)
            setShowCheckout(true)
          }}
        />
      )}

      {showCheckout && (
        <OrderCheckout
          items={cartItems}
          onBack={() => {
            setShowCheckout(false)
            setShowCart(true)
          }}
          onSuccess={handleOrderSuccess}
        />
      )}

      {orderConfirmation && (
        <div className="modal" role="presentation">
          <div className="modal__panel" role="dialog" aria-modal="true">
            <div className="modal__body">
              <h2>Order submitted successfully!</h2>
              <p>Your rice order has been received.</p>
              <p>
                Order number:{' '}
                <strong>
                  {orderConfirmation.order_number ||
                    orderConfirmation.orderNumber ||
                    'Please contact the store for confirmation.'}
                </strong>
              </p>
              <button
                type="button"
                className="btn btn--green"
                onClick={() => setOrderConfirmation(null)}
              >
                Continue shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
