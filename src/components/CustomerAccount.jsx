
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import Catalog from './Catalog.jsx'

export default function CustomerAccount() {
  const [user, setUser] = useState(null)
  const [customer, setCustomer] = useState(null)
  const [orders, setOrders] = useState([])
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [notificationError, setNotificationError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [reorderRequest, setReorderRequest] = useState(null)
  const [reorderingOrder, setReorderingOrder] = useState(null)
  const [reorderMessage, setReorderMessage] = useState('')

  // Load customer account and orders.
  useEffect(() => {
    async function loadAccount() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError || !authData.user) {
          window.location.href = '/login'
          return
        }

        const currentUser = authData.user
        setUser(currentUser)

        const { data: customerData, error: customerError } =
          await supabase
            .from('customers')
            .select('id, full_name, phone, points_balance')
            .eq('auth_user_id', currentUser.id)
            .single()

        if (customerError) throw customerError

        setCustomer(customerData)

        const { data: orderData, error: orderError } =
          await supabase
            .from('customer_orders')
            .select(`
              id,
              order_number,
              status,
              subtotal,
              fulfillment_method,
              created_at
            `)
            .eq('customer_id', customerData.id)
            .order('created_at', { ascending: false })

        if (orderError) throw orderError

        setOrders(orderData || [])
      } catch (err) {
        setError(err.message || 'Unable to load your account.')
      } finally {
        setLoading(false)
      }
    }

    loadAccount()
  }, [])

  // Load notifications belonging to this customer.
  async function loadNotifications(customerId) {
    const { data, error } = await supabase
      .from('customer_notifications')
      .select('id, order_id, title, message, is_read, created_at')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })

    if (error) {
      setNotificationError(error.message)
      return
    }

    setNotificationError('')
    setNotifications(data || [])
  }

  // Check for new notifications every 20 seconds.
  useEffect(() => {
    if (!customer?.id) return

    loadNotifications(customer.id)

    const interval = setInterval(() => {
      loadNotifications(customer.id)
    }, 20000)

    return () => clearInterval(interval)
  }, [customer?.id])

  // Mark one notification as read.
  async function markNotificationAsRead(notificationId) {
    const { error } = await supabase
      .from('customer_notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('customer_id', customer.id)

    if (error) {
      setNotificationError(error.message)
      return
    }

    setNotifications(previous =>
      previous.map(notification =>
        notification.id === notificationId
          ? { ...notification, is_read: true }
          : notification
      )
    )
  }

  // Mark all notifications as read.
  async function markAllNotificationsAsRead() {
    const unreadIds = notifications
      .filter(notification => !notification.is_read)
      .map(notification => notification.id)

    if (unreadIds.length === 0) return

    const { error } = await supabase
      .from('customer_notifications')
      .update({ is_read: true })
      .eq('customer_id', customer.id)
      .in('id', unreadIds)

    if (error) {
      setNotificationError(error.message)
      return
    }

    setNotifications(previous =>
      previous.map(notification => ({
        ...notification,
        is_read: true,
      }))
    )
  }

  async function handleReorder(order) {
    setReorderMessage('')
    setReorderingOrder(order.id)

    const { data, error } = await supabase
      .from('customer_order_items')
      .select('product_id, product_name, order_type, quantity')
      .eq('order_id', order.id)

    setReorderingOrder(null)

    if (error) {
      setReorderMessage(
        `Unable to retrieve this order: ${error.message}`
      )
      return
    }

    if (!data || data.length === 0) {
      setReorderMessage('No products were found in this order.')
      return
    }

    setReorderRequest({
      id: `${order.id}-${Date.now()}`,
      items: data,
    })
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (loading) {
    return (
      <main className="customer-auth-page">
        <section className="customer-auth-card">
          <p>Loading your account...</p>
        </section>
      </main>
    )
  }

  const fullName =
    customer?.full_name ||
    user?.user_metadata?.full_name ||
    'Customer'

  const unreadCount = notifications.filter(
    notification => !notification.is_read
  ).length

  return (
    <main className="customer-dashboard">
      <header className="customer-dashboard-header">
        <div className="customer-dashboard-hero">
          <div className="customer-dashboard-hero-top">
            <a href="/" className="customer-dashboard-logo">
              GCRICE<span>.</span>
            </a>

           <div className="customer-header-actions">
  <span className="customer-dashboard-portal-label">
    CUSTOMER PORTAL
  </span>

  <button
    type="button"
    className="customer-notification-bell"
    onClick={() => setShowNotifications(previous => !previous)}
    aria-label={`Notifications, ${unreadCount} unread`}
    aria-expanded={showNotifications}
  >
    🔔
    {unreadCount > 0 && (
      <span className="customer-notification-count">
        {unreadCount > 99 ? '99+' : unreadCount}
      </span>
    )}
  </button>

  <button
    type="button"
    className="customer-dashboard-logout"
    onClick={handleLogout}
  >
    Log Out ↗
  </button>
</div>
          </div>

          {showNotifications && (
            <div className="customer-notification-panel">
              <div className="customer-notification-heading">
                <h3>Notifications</h3>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsAsRead}
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              {notificationError && (
                <p className="auth-error">
                  {notificationError}
                </p>
              )}

              {notifications.length === 0 ? (
                <p className="customer-notification-empty">
                  You're all caught up! No notifications yet.
                </p>
              ) : (
                <div className="customer-notification-list">
                  {notifications.map(notification => (
                    <article
                      key={notification.id}
                      className={`customer-notification-item ${
                        notification.is_read ? 'is-read' : 'is-unread'
                      }`}
                    >
                      <div className="customer-notification-item-top">
                        <strong>{notification.title}</strong>

                        {!notification.is_read && (
                          <span className="customer-notification-dot" />
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <div className="customer-notification-item-footer">
                        <span>
                          {new Date(
                            notification.created_at
                          ).toLocaleString()}
                        </span>

                        {!notification.is_read && (
                          <button
                            type="button"
                            onClick={() =>
                              markNotificationAsRead(notification.id)
                            }
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="customer-dashboard-hero-content">
            <div className="customer-dashboard-hero-text">
              <span className="customer-dashboard-eyebrow">
                WELCOME TO YOUR RICE SHOPPING ACCOUNT
              </span>

              <h1>Welcome back, {fullName}! 👋</h1>

              <p>
                Fresh choices, great value, and convenient rice shopping
                all in one place.
              </p>

              <nav className="customer-dashboard-nav">
                <a href="#customer-products">Browse Products</a>
                <a href="#customer-orders">My Orders</a>
              </nav>
            </div>

            <div
              className="customer-dashboard-hero-decoration"
              aria-hidden="true"
            >
              <span>🌾</span>
              <small>QUALITY RICE</small>
              <small>HAPPY HOME</small>
            </div>
          </div>

          
        </div>
      </header>

      <div className="customer-dashboard-content">
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <section className="customer-dashboard-overview">
          <article className="customer-account-details">
            <h2>My Profile</h2>
            <p><strong>Name:</strong> {fullName}</p>
            <p><strong>Email:</strong> {user?.email}</p>
            <p>
              <strong>Phone:</strong>{' '}
              {customer?.phone || user?.user_metadata?.phone || 'Not provided'}
            </p>
          </article>

          <article className="customer-loyalty-card">
            <span>MY LOYALTY POINTS</span>
            <strong>{customer?.points_balance ?? 0}</strong>
            <p>Earn 1 point for every ₱50 spent.</p>
          </article>
        </section>

        <section
          className="customer-dashboard-shop"
          id="customer-products"
        >
          <Catalog
            reorderRequest={reorderRequest}
            onReorderComplete={() => setReorderRequest(null)}
          />
        </section>

        <section
          className="customer-orders-section"
          id="customer-orders"
        >
          {reorderMessage && (
            <div className="auth-error" role="status">
              {reorderMessage}
            </div>
          )}

          {reorderRequest && (
            <p className="customer-reorder-message" role="status">
              Adding your previous order to your cart...
            </p>
          )}

          <h2>My Orders</h2>

          {orders.length === 0 ? (
            <p>You don't have any online orders yet.</p>
          ) : (
            <div className="customer-orders-list">
              {orders.map(order => (
                <article
                  className="customer-order-card"
                  key={order.id}
                >
                  <div>
                    <strong>{order.order_number}</strong>
                    <span>
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p>
                    Total: ₱{Number(order.subtotal).toFixed(2)}
                  </p>

                  <div className="customer-order-footer">
                    <span>{order.fulfillment_method}</span>
                    <span
                      className={`order-status ${String(
                        order.status
                      ).toLowerCase()}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn--green customer-reorder-button"
                    onClick={() => handleReorder(order)}
                    disabled={
                      reorderingOrder === order.id ||
                      Boolean(reorderRequest)
                    }
                  >
                    {reorderingOrder === order.id
                      ? 'Loading order...'
                      : '↻ Reorder'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
