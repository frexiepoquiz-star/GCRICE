
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import ExpenseManagement from './ExpenseManagement.jsx'
import CustomerLoyalty from './CustomerLoyalty.jsx'
import ReceiptPrint from './ReceiptPrint.jsx'
const OWNER_ID = 'b1c18b44-52b3-413d-a6dd-2f08f96c6f6d'

const navigation = [
  { id: 'inventory', icon: '▦', label: 'Product inventory' },
  { id: 'stock', icon: '↕', label: 'Stock In / Out' },
  { id: 'pos', icon: '₱', label: 'Sales / Point of Sale' },
  { id: 'reports', icon: '▤', label: 'Reports & analytics' },
  { id: 'orders', icon: '🛒', label: 'Online Orders' },
  { id: 'expenses', icon: '💸', label: 'Expense Management' },
  { id: 'loyalty', icon: '🎁', label: 'Customer Loyalty' },
]

const statusLabels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  rejected: 'Rejected',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function money(value) {
  return `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function imagePath(path) {
  if (!path) return '/images/placeholder.svg'
  if (path.startsWith('http')) return path
  return `/${path.replace(/^\/+/, '')}`
}

function formatDate(value) {
  return new Date(value).toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function AdminDashboard() {
  const [products, setProducts] = useState([])
  const [updatingAvailability, setUpdatingAvailability] = useState(null)
  const [search, setSearch] = useState('')
  const [activePage, setActivePage] = useState('inventory')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')

  const [orders, setOrders] = useState([])
  const [orderItems, setOrderItems] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [orderSearch, setOrderSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState('all')
  const [paymentMethods, setPaymentMethods] = useState({})
  const [updatingOrder, setUpdatingOrder] = useState(null)
  const [orderMessage, setOrderMessage] = useState('')

  const [refreshOrders, setRefreshOrders] = useState(0)

  // Stock In / Out state
  const [movements, setMovements] = useState([])
  const [stockType, setStockType] = useState('stock_in')
  const [stockProduct, setStockProduct] = useState('')
  const [stockQuantity, setStockQuantity] = useState('')
  const [stockNotes, setStockNotes] = useState('')
  const [stockLoading, setStockLoading] = useState(false)
  const [stockSaving, setStockSaving] = useState(false)
  const [stockError, setStockError] = useState('')
  const [stockMessage, setStockMessage] = useState('')

  // Sales / Point of Sale state
  const [saleType, setSaleType] = useState('retail')
  const [posCustomers, setPosCustomers] = useState([])
const [selectedPosCustomer, setSelectedPosCustomer] = useState('')
const [pointsToRedeem, setPointsToRedeem] = useState('0')
const [posCustomersLoading, setPosCustomersLoading] = useState(false)
  const [cart, setCart] = useState([])
  const [posProduct, setPosProduct] = useState('')
  const [posQuantity, setPosQuantity] = useState('1')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [amountPaid, setAmountPaid] = useState('')
  const [saleNotes, setSaleNotes] = useState('')
  const [posSaving, setPosSaving] = useState(false)
  const [posError, setPosError] = useState('')
  const [posMessage, setPosMessage] = useState('')
  const [salesHistory, setSalesHistory] = useState([])
  const [salesHistoryLoading, setSalesHistoryLoading] = useState(false)
  const [selectedReceipt, setSelectedReceipt] = useState(null)
const [selectedReceiptItems, setSelectedReceiptItems] = useState([])
const [receiptLoading, setReceiptLoading] = useState(false)
const [receiptError, setReceiptError] = useState('')
  const [reportSales, setReportSales] = useState([])
  const [reportItems, setReportItems] = useState([])
  const [reportExpenses, setReportExpenses] = useState([])
  const [reportMovements, setReportMovements] = useState([])
  const [reportCustomerCount, setReportCustomerCount] = useState(0)
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportsError, setReportsError] = useState('')
  const [reportRange, setReportRange] = useState('30')
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    category: 'Rice',
    retail_price: '',
    wholesale_price: '',
    sack_weight_kg: '25',
    stock_kg: '0',
    low_stock_threshold_kg: '25',
    availability: 'available',
  })
  const [newProductImage, setNewProductImage] = useState(null)
  const [addProductSaving, setAddProductSaving] = useState(false)
  const [addProductError, setAddProductError] = useState('')
  const [addProductMessage, setAddProductMessage] = useState('')

  useEffect(() => {
    async function loadInventory() {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser()

      if (authError || !user || user.id !== OWNER_ID) {
        await supabase.auth.signOut()
        window.location.replace('/admin')
        return
      }

      setEmail(user.email || '')

      const { data, error: productError } = await supabase
        .from('products')
        .select('*')
        .order('id', { ascending: true })

      if (productError) {
        setError(productError.message)
      } else {
        setProducts(data || [])
      }

      setLoading(false)
    }

    loadInventory()
  }, [])

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true)
    setOrdersError('')
    setOrderMessage('')

    const { data: orderData, error: orderError } = await supabase
      .from('customer_orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (orderError) {
      setOrdersError(orderError.message)
      setOrdersLoading(false)
      return
    }

    const orderList = orderData || []
    setOrders(orderList)

    if (orderList.length === 0) {
      setOrderItems([])
      setOrdersLoading(false)
      return
    }

    const orderIds = orderList.map(order => order.id)

    const { data: itemsData, error: itemsError } = await supabase
      .from('customer_order_items')
      .select('*')
      .in('order_id', orderIds)

    if (itemsError) {
      setOrdersError(itemsError.message)
    } else {
      setOrderItems(itemsData || [])
    }

    setOrdersLoading(false)
  }, [])

  const loadStockMovements = useCallback(async () => {
    setStockLoading(true)
    setStockError('')

    const { data, error } = await supabase
      .from('inventory_movements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) {
      setStockError(error.message)
    } else {
      setMovements(data || [])
    }

    setStockLoading(false)
  }, [])

  useEffect(() => {
    if (activePage === 'orders') {
      loadOrders()
    }
  }, [activePage, loadOrders, refreshOrders])

  useEffect(() => {
    if (activePage === 'stock') {
      loadStockMovements()
    }
  }, [activePage, loadStockMovements])

  const loadSalesHistory = useCallback(async () => {
    setSalesHistoryLoading(true)
    const { data, error } = await supabase
      .from('sales')
      .select('id, receipt_number, transaction_type, payment_method, total_amount, amount_paid, change_amount, created_at')
      .order('created_at', { ascending: false })
      .limit(30)

    if (error) {
      setPosError(error.message)
    } else {
      setSalesHistory(data || [])
    }
    setSalesHistoryLoading(false)
  }, [])

  const loadReports = useCallback(async () => {
    setReportsLoading(true)
    setReportsError('')

    const [
      { data: salesData, error: salesError },
      { data: expensesData, error: expensesError },
      { data: movementsData, error: movementsError },
      { count: customerCount, error: customersError },
    ] = await Promise.all([
      supabase
        .from('sales')
        .select('id, receipt_number, transaction_type, payment_method, total_amount, created_at')
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase
        .from('expenses')
        .select('id, category, amount, expense_date, description, payment_method')
        .order('expense_date', { ascending: false })
        .limit(1000),
      supabase
        .from('inventory_movements')
        .select('id, movement_type, quantity_kg, created_at')
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase
        .from('customers')
        .select('id', { count: 'exact', head: true }),
    ])

    const firstError = salesError || expensesError || movementsError || customersError
    if (firstError) {
      setReportsError(firstError.message)
      setReportsLoading(false)
      return
    }

    const saleList = salesData || []
    setReportSales(saleList)
    setReportExpenses(expensesData || [])
    setReportMovements(movementsData || [])
    setReportCustomerCount(customerCount || 0)

    if (saleList.length === 0) {
      setReportItems([])
      setReportsLoading(false)
      return
    }

    const { data: itemData, error: itemError } = await supabase
      .from('sale_items')
      .select('id, sale_id, product_name, quantity_kg, line_total')
      .in('sale_id', saleList.map(sale => sale.id))

    if (itemError) setReportsError(itemError.message)
    else setReportItems(itemData || [])
    setReportsLoading(false)
  }, [])

  useEffect(() => {
    if (activePage === 'pos') {
      setPosError('')
      loadSalesHistory()
    }
  }, [activePage, loadSalesHistory])
  useEffect(() => {
  if (activePage !== 'pos') return

  async function loadPosCustomers() {
    setPosCustomersLoading(true)

    const { data, error } = await supabase
      .from('customers')
      .select('id, full_name, phone, points_balance')
      .order('full_name', { ascending: true })

    if (error) {
      setPosError(`Could not load customers: ${error.message}`)
    } else {
      setPosCustomers(data || [])
    }

    setPosCustomersLoading(false)
  }

  loadPosCustomers()
}, [activePage])

  useEffect(() => {
    if (activePage === 'reports') loadReports()
  }, [activePage, loadReports])

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim()

    if (!term) return products

    return products.filter(product =>
      [product.name, product.category, product.description]
        .filter(Boolean)
        .some(value => value.toLowerCase().includes(term))
    )
  }, [products, search])

  const availableCount = products.filter(
    product => product.availability === 'available'
  ).length

  const lowStockCount = products.filter(
    product =>
      Number(product.stock_kg) <=
      Number(product.low_stock_threshold_kg)
  ).length

  const filteredOrders = useMemo(() => {
    const term = orderSearch.toLowerCase().trim()

    return orders.filter(order => {
      const matchesStatus =
        orderFilter === 'all' || order.status === orderFilter

      const matchesSearch =
        !term ||
        [
          order.order_number,
          order.customer_name,
          order.customer_phone,
          order.customer_email,
        ]
          .filter(Boolean)
          .some(value => value.toLowerCase().includes(term))

      return matchesStatus && matchesSearch
    })
  }, [orders, orderSearch, orderFilter])

  const filteredReportSales = useMemo(() => {
    if (reportRange === 'all') return reportSales
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - Number(reportRange))
    return reportSales.filter(sale => new Date(sale.created_at) >= cutoff)
  }, [reportSales, reportRange])

  const filteredReportItems = useMemo(() => {
    const ids = new Set(filteredReportSales.map(sale => String(sale.id)))
    return reportItems.filter(item => ids.has(String(item.sale_id)))
  }, [reportItems, filteredReportSales])

  const reportRevenue = filteredReportSales.reduce(
    (sum, sale) => sum + Number(sale.total_amount || 0), 0
  )

  const filteredReportExpenses = useMemo(() => {
    if (reportRange === 'all') return reportExpenses
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - Number(reportRange))
    return reportExpenses.filter(expense => {
      const expenseDate = new Date(`${expense.expense_date}T00:00:00`)
      return expenseDate >= cutoff
    })
  }, [reportExpenses, reportRange])

  const reportExpenseTotal = filteredReportExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  )

  const estimatedNetAfterExpenses = reportRevenue - reportExpenseTotal

  const filteredReportMovements = useMemo(() => {
    if (reportRange === 'all') return reportMovements
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - Number(reportRange))
    return reportMovements.filter(movement => new Date(movement.created_at) >= cutoff)
  }, [reportMovements, reportRange])

  const stockInKg = filteredReportMovements
    .filter(movement => movement.movement_type === 'stock_in')
    .reduce((sum, movement) => sum + Number(movement.quantity_kg || 0), 0)

  const stockOutKg = filteredReportMovements
    .filter(movement => ['stock_out', 'sale'].includes(movement.movement_type))
    .reduce((sum, movement) => sum + Number(movement.quantity_kg || 0), 0)
  const retailSalesCount = filteredReportSales.filter(
    sale => sale.transaction_type === 'retail'
  ).length
  const wholesaleSalesCount = filteredReportSales.filter(
    sale => sale.transaction_type === 'wholesale'
  ).length

  const bestSellingProducts = useMemo(() => {
    const totals = new Map()
    filteredReportItems.forEach(item => {
      const name = item.product_name || 'Unnamed product'
      const row = totals.get(name) || { name, quantityKg: 0, revenue: 0 }
      row.quantityKg += Number(item.quantity_kg || 0)
      row.revenue += Number(item.line_total || 0)
      totals.set(name, row)
    })
    return [...totals.values()].sort((a, b) => b.quantityKg - a.quantityKg).slice(0, 6)
  }, [filteredReportItems])

  const dailyReportTotals = useMemo(() => {
    const days = []
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - offset)
      const nextDate = new Date(date)
      nextDate.setDate(nextDate.getDate() + 1)
      const total = reportSales
        .filter(sale => {
          const created = new Date(sale.created_at)
          return created >= date && created < nextDate
        })
        .reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0)
      days.push({ label: date.toLocaleDateString('en-PH', { weekday: 'short' }), total })
    }
    return days
  }, [reportSales])

  const maxDailyReportTotal = Math.max(...dailyReportTotals.map(day => day.total), 1)

  function itemsForOrder(orderId) {
    return orderItems.filter(item => item.order_id === orderId)
  }

  async function updateOrderStatus(order, newStatus) {
    const paymentMethod = paymentMethods[order.id] || 'cash'

    const actionLabels = {
      confirmed: 'confirm',
      rejected: 'reject',
      preparing: 'move to preparing',
      ready: 'mark as ready',
      completed: 'complete',
      cancelled: 'cancel',
    }

    const action = actionLabels[newStatus] || 'update'

    if (
      !window.confirm(
        `Are you sure you want to ${action} order ${order.order_number}?`
      )
    ) {
      return
    }

    setUpdatingOrder(order.id)
    setOrdersError('')
    setOrderMessage('')

    const { error: updateError } = await supabase.rpc(
      'update_customer_order_status',
      {
        p_order_id: order.id,
        p_new_status: newStatus,
        p_payment_method: paymentMethod,
      }
    )

    if (updateError) {
      setOrdersError(updateError.message)
      setUpdatingOrder(null)
      return
    }

    // Send an email notification to the customer.
    let emailError = null

    if (!order.customer_email) {
      emailError = new Error('Customer email address is missing.')
    } else {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.access_token) {
        emailError = new Error('Owner session is unavailable.')
      } else {
        const { error } = await supabase.functions.invoke(
          'bright-task',
          {
            body: {
              email: order.customer_email,
              orderNumber: order.order_number,
              status: newStatus,
            },
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          }
        )

        emailError = error
      }
    }

    setOrderMessage(
  emailError
    ? `Order ${order.order_number} updated, but email notification failed: ${emailError.message}`
    : `Order ${order.order_number} updated and customer email notification sent.`
)

    setUpdatingOrder(null)
    await loadOrders()

    // Refresh inventory in case an order was completed.
    if (newStatus === 'completed') {
      const { data } = await supabase
        .from('products')
        .select('*')
        .order('id', { ascending: true })

      if (data) setProducts(data)
    }
  }

  async function handleStockSubmit(e) {
    e.preventDefault()
    setStockError('')
    setStockMessage('')

    if (!stockProduct || !stockQuantity || Number(stockQuantity) <= 0) {
      setStockError('Please select a product and enter a quantity greater than zero.')
      return
    }

    setStockSaving(true)

    const { data, error } = await supabase.rpc('manage_stock_movement', {
      p_product_id: Number(stockProduct),
      p_movement_type: stockType,
      p_quantity_kg: Number(stockQuantity),
      p_notes: stockNotes.trim() || null,
    })

    if (error) {
      setStockError(error.message)
      setStockSaving(false)
      return
    }

    setStockMessage(
      `Stock updated successfully. Previous: ${Number(data.previous_stock_kg).toLocaleString('en-PH')} kg. New stock: ${Number(data.new_stock_kg).toLocaleString('en-PH')} kg.`
    )
    setStockQuantity('')
    setStockNotes('')

    const { data: updatedProducts, error: productError } = await supabase
      .from('products')
      .select('*')
      .order('id', { ascending: true })

    if (productError) {
      setStockError(productError.message)
    } else {
      setProducts(updatedProducts || [])
    }

    await loadStockMovements()
    setStockSaving(false)
  }


  const cartSubtotal = cart.reduce((sum, item) => {
    const product = products.find(row => Number(row.id) === Number(item.product_id))
    if (!product) return sum
    const price = saleType === 'retail'
      ? Number(product.retail_price || 0)
      : Number(product.wholesale_price || 0)
    return sum + price * Number(item.quantity)
  }, 0)
const selectedCustomerData = posCustomers.find(
  customer => customer.id === selectedPosCustomer
)

const maxRedeemablePoints = Math.min(
  Math.floor(Number(selectedCustomerData?.points_balance || 0) / 50) * 50,
  Math.floor(cartSubtotal / 20) * 50
)

const redeemPoints = Math.min(
  Math.floor(Number(pointsToRedeem || 0) / 50) * 50,
  maxRedeemablePoints
)

const loyaltyDiscount = (redeemPoints / 50) * 20
const finalTotal = Math.max(0, cartSubtotal - loyaltyDiscount)
  function addPosItem() {
    setPosError('')
    setPosMessage('')
    const product = products.find(row => Number(row.id) === Number(posProduct))
    const quantity = Number(posQuantity)

    if (!product) {
      setPosError('Please select a rice product.')
      return
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setPosError('Enter a quantity greater than zero.')
      return
    }
    if (saleType === 'wholesale' && (!product.sack_weight_kg || !product.wholesale_price)) {
      setPosError('This product is missing its wholesale price or sack weight.')
      return
    }
    const existing = cart.find(item => Number(item.product_id) === Number(product.id))
    const nextQuantity = quantity + (existing ? Number(existing.quantity) : 0)
    const neededKg = saleType === 'retail'
      ? nextQuantity
      : nextQuantity * Number(product.sack_weight_kg || 25)

    if (neededKg > Number(product.stock_kg || 0)) {
      setPosError(`Not enough stock for ${product.name}. Available: ${Number(product.stock_kg || 0)} kg.`)
      return
    }

    setCart(previous => existing
      ? previous.map(item => Number(item.product_id) === Number(product.id)
          ? { ...item, quantity: nextQuantity }
          : item)
      : [...previous, { product_id: Number(product.id), quantity }]
    )
    setPosProduct('')
    setPosQuantity('1')
  }

  function changeCartQuantity(productId, value) {
    const quantity = Number(value)
    if (!Number.isFinite(quantity) || quantity <= 0) return
    const product = products.find(row => Number(row.id) === Number(productId))
    if (!product) return
    const neededKg = saleType === 'retail'
      ? quantity
      : quantity * Number(product.sack_weight_kg || 25)
    if (neededKg > Number(product.stock_kg || 0)) {
      setPosError(`Not enough stock for ${product.name}.`)
      return
    }
    setPosError('')
    setCart(previous => previous.map(item =>
      Number(item.product_id) === Number(productId)
        ? { ...item, quantity }
        : item
    ))
  }
async function openReceipt(sale) {
  setReceiptLoading(true)
  setReceiptError('')

  const { data: saleData, error: saleError } = await supabase
    .from('sales')
    .select('*')
    .eq('id', sale.id)
    .single()

  if (saleError) {
    setReceiptError(saleError.message)
    setReceiptLoading(false)
    return
  }

  const { data: itemsData, error: itemsError } = await supabase
    .from('sale_items')
    .select('*')
    .eq('sale_id', sale.id)
    .order('id')

  if (itemsError) {
    setReceiptError(itemsError.message)
    setReceiptLoading(false)
    return
  }

  setSelectedReceipt(saleData)
  setSelectedReceiptItems(itemsData || [])
  setReceiptLoading(false)
}
  
async function submitPosSale(e) {
  e.preventDefault()
  setPosError('')
  setPosMessage('')

  if (cart.length === 0) {
    setPosError('Add at least one product to the sale.')
    return
  }

  const paid = paymentMethod === 'cash'
    ? Number(amountPaid)
    : finalTotal

  if (!Number.isFinite(paid) || paid < finalTotal) {
    setPosError('Amount received must be equal to or greater than the discounted total.')
    return
  }

  if (!window.confirm(
    `Subtotal: ${money(cartSubtotal)}\n` +
    `Loyalty discount: ${money(loyaltyDiscount)}\n` +
    `Final total: ${money(finalTotal)}\n\n` +
    `Record this ${saleType} sale? This will deduct stock and update loyalty points.`
  )) {
    return
  }

  setPosSaving(true)

  const { data, error } = await supabase.rpc('process_pos_sale', {
    p_transaction_type: saleType,
    p_payment_method: paymentMethod,
    p_amount_paid: paid,
    p_items: cart.map(item => ({
      product_id: item.product_id,
      quantity: Number(item.quantity),
    })),
    p_notes: saleNotes.trim() || null,
    p_customer_id: selectedPosCustomer || null,
    p_points_to_redeem: redeemPoints,
  })

  if (error) {
    setPosError(error.message)
    setPosSaving(false)
    return
  }

  setPosMessage(
    `Sale saved! Receipt: ${data.receipt_number}. ` +
    `Discount: ${money(data.discount_amount)}. ` +
    `Points redeemed: ${data.points_redeemed}. ` +
    `Points earned: ${data.loyalty_points_earned}. ` +
    `Change: ${money(data.change_amount)}.`
  )

  setCart([])
  setAmountPaid('')
  setSaleNotes('')
  setSelectedPosCustomer('')
  setPointsToRedeem('0')

  const { data: updatedProducts, error: productError } = await supabase
    .from('products')
    .select('*')
    .order('id', { ascending: true })

  if (!productError) setProducts(updatedProducts || [])

  await loadSalesHistory()

  setPosSaving(false)
}


async function toggleProductAvailability(product) {
  const newAvailability =
    product.availability === 'available'
      ? 'unavailable'
      : 'available'

  setUpdatingAvailability(product.id)
  setError('')

  const { error: updateError } = await supabase
    .from('products')
    .update({ availability: newAvailability })
    .eq('id', product.id)

  if (updateError) {
    setError(`Could not update availability: ${updateError.message}`)
    setUpdatingAvailability(null)
    return
  }

  setProducts(previous =>
    previous.map(item =>
      item.id === product.id
        ? { ...item, availability: newAvailability }
        : item
    )
  )

  setUpdatingAvailability(null)
}

  function updateNewProduct(field, value) {
    setNewProduct(previous => ({ ...previous, [field]: value }))
  }

  async function handleAddProduct(e) {
    e.preventDefault()
    setAddProductError('')
    setAddProductMessage('')

    const retail = Number(newProduct.retail_price)
    const wholesale = Number(newProduct.wholesale_price)
    const sackWeight = Number(newProduct.sack_weight_kg)
    const stock = Number(newProduct.stock_kg)
    const threshold = Number(newProduct.low_stock_threshold_kg)

    if (!newProduct.name.trim()) {
      setAddProductError('Please enter the product name.')
      return
    }
    if (!Number.isFinite(retail) || retail <= 0 ||
        !Number.isFinite(wholesale) || wholesale <= 0) {
      setAddProductError('Enter valid retail and wholesale prices greater than zero.')
      return
    }
    if (!Number.isFinite(sackWeight) || sackWeight <= 0 ||
        !Number.isFinite(stock) || stock < 0 ||
        !Number.isFinite(threshold) || threshold < 0) {
      setAddProductError('Check the sack weight, stock, and low-stock threshold.')
      return
    }
    if (newProductImage && !newProductImage.type.startsWith('image/')) {
      setAddProductError('Please choose an image file.')
      return
    }
    if (newProductImage && newProductImage.size > 5 * 1024 * 1024) {
      setAddProductError('The product image must be 5 MB or smaller.')
      return
    }

    setAddProductSaving(true)
    let uploadedImagePath = null
    let uploadedStoragePath = null

    if (newProductImage) {
      const safeName = newProductImage.name
        .toLowerCase()
        .replace(/[^a-z0-9.-]+/g, '-')
      uploadedStoragePath = `products/${Date.now()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(uploadedStoragePath, newProductImage, {
          cacheControl: '3600',
          upsert: false,
          contentType: newProductImage.type,
        })

      if (uploadError) {
        setAddProductError(`Image upload failed: ${uploadError.message}`)
        setAddProductSaving(false)
        return
      }

      const { data: publicImage } = supabase.storage
        .from('product-images')
        .getPublicUrl(uploadedStoragePath)
      uploadedImagePath = publicImage?.publicUrl || null
    }

    const { error: insertError } = await supabase
      .from('products')
      .insert({
        name: newProduct.name.trim(),
        description: newProduct.description.trim() || null,
        category: newProduct.category.trim() || 'Rice',
        retail_price: retail,
        wholesale_price: wholesale,
        sack_weight_kg: sackWeight,
        stock_kg: stock,
        low_stock_threshold_kg: threshold,
        availability: stock > 0 ? newProduct.availability : 'unavailable',
        image: uploadedImagePath,
      })

    if (insertError) {
      if (uploadedStoragePath) {
        await supabase.storage.from('product-images').remove([uploadedStoragePath])
      }
      setAddProductError(`Could not save product: ${insertError.message}`)
      setAddProductSaving(false)
      return
    }

    const { data: refreshedProducts, error: refreshError } = await supabase
      .from('products')
      .select('*')
      .order('id', { ascending: true })

    if (!refreshError) setProducts(refreshedProducts || [])

    setNewProduct({
      name: '',
      description: '',
      category: 'Rice',
      retail_price: '',
      wholesale_price: '',
      sack_weight_kg: '25',
      stock_kg: '0',
      low_stock_threshold_kg: '25',
      availability: 'available',
    })
    setNewProductImage(null)
    setAddProductMessage('Product added successfully to your catalog.')
    setAddProductSaving(false)
  }

  async function logout() {
    await supabase.auth.signOut()
    window.location.replace('/admin')
  }

  function selectPage(page) {
    setActivePage(page)
  }

  function exportReportsCsv() {
    const escapeCsv = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const rows = [
      ['GCRICE REPORT', 'Selected period', reportRange === 'all' ? 'All time' : `Last ${reportRange} days`],
      ['Sales revenue', reportRevenue],
      ['Recorded expenses', reportExpenseTotal],
      ['Revenue after expenses (not net profit)', estimatedNetAfterExpenses],
      [],
      ['SALES'],
      ['Date', 'Receipt number', 'Transaction type', 'Payment method', 'Total'],
      ...filteredReportSales.map(sale => [
        sale.created_at,
        sale.receipt_number,
        sale.transaction_type,
        sale.payment_method,
        sale.total_amount,
      ]),
      [],
      ['EXPENSES'],
      ['Expense date', 'Category', 'Description', 'Payment method', 'Amount'],
      ...filteredReportExpenses.map(expense => [
        expense.expense_date,
        expense.category,
        expense.description,
        expense.payment_method,
        expense.amount,
      ]),
    ]

    const csv = rows.map(row => row.map(escapeCsv).join(',')).join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `GCRICE-report-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function renderOrderActions(order) {
    const busy = updatingOrder === order.id

    return (
      <div className="gcr-order-actions">
        {order.status === 'pending' && (
          <>
            <button
              className="gcr-primary-button"
              disabled={busy}
              onClick={() => updateOrderStatus(order, 'confirmed')}
            >
              Confirm
            </button>
            <button
              className="gcr-danger-button"
              disabled={busy}
              onClick={() => updateOrderStatus(order, 'rejected')}
            >
              Reject
            </button>
          </>
        )}

        {order.status === 'confirmed' && (
          <button
            className="gcr-primary-button"
            disabled={busy}
            onClick={() => updateOrderStatus(order, 'preparing')}
          >
            Start preparing
          </button>
        )}

        {order.status === 'preparing' && (
          <button
            className="gcr-primary-button"
            disabled={busy}
            onClick={() => updateOrderStatus(order, 'ready')}
          >
            Mark as ready
          </button>
        )}

        {order.status === 'ready' && (
          <div className="gcr-complete-controls">
            <select
              value={paymentMethods[order.id] || 'cash'}
              onChange={e =>
                setPaymentMethods(previous => ({
                  ...previous,
                  [order.id]: e.target.value,
                }))
              }
              disabled={busy}
            >
              <option value="cash">Cash</option>
              <option value="gcash">GCash</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="other">Other</option>
            </select>

            <button
              className="gcr-primary-button"
              disabled={busy}
              onClick={() => updateOrderStatus(order, 'completed')}
            >
              Complete order
            </button>
          </div>
        )}

        {(order.status === 'completed' ||
          order.status === 'rejected' ||
          order.status === 'cancelled') && (
          <span className="gcr-order-finished">
            No further actions
          </span>
        )}

        {busy && <span>Updating...</span>}
      </div>
    )
  }

  return (
    <div className="gcr-admin">
      <aside className="gcr-sidebar">
        <div className="gcr-brand">
          <div className="gcr-brand-mark">G</div>
          <div>
            <strong>GCRICE</strong>
            <span>OWNER PORTAL</span>
          </div>
        </div>

        <p className="gcr-sidebar-label">WORKSPACE</p>

        <nav className="gcr-navigation">
          {navigation.map(item => (
            <button
              key={item.id}
              className={
                activePage === item.id
                  ? 'gcr-nav-item active'
                  : 'gcr-nav-item'
              }
              onClick={() => selectPage(item.id)}
            >
              <span className="gcr-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}

          <button
            className={
              activePage === 'add'
                ? 'gcr-nav-item active'
                : 'gcr-nav-item'
            }
            onClick={() => selectPage('add')}
          >
            <span className="gcr-nav-icon">＋</span>
            Add new product
          </button>
        </nav>

        <div className="gcr-sidebar-bottom">
          <a href="/" className="gcr-public-link">
            ↗ View public website
          </a>

          <div className="gcr-owner">
            <div className="gcr-owner-avatar">G</div>
            <div>
              <strong>Store Owner</strong>
              <span>{email}</span>
            </div>
          </div>

          <button className="gcr-logout" onClick={logout}>
            Sign out →
          </button>
        </div>
      </aside>

      <main className="gcr-content">
        <header className="gcr-header">
          <div>
            <span className="gcr-eyebrow">GCRICE / MANAGEMENT</span>
            <h1>
              {activePage === 'inventory'
                ? 'Product inventory'
                : activePage === 'orders'
                  ? 'Online Orders'
                  : navigation.find(item => item.id === activePage)?.label ||
                    'Add new product'}
            </h1>
          </div>

          <span className="gcr-connected">
            <i /> Connected
          </span>
        </header>

        <div className="gcr-page-content">
          {activePage === 'inventory' && (
            <>
              <section className="gcr-banner">
                <div>
                  <span className="gcr-eyebrow">STORE OVERVIEW</span>
                  <h2>Your rice business, at a glance.</h2>
                  <p>
                    Keep your product information and inventory up to date.
                  </p>
                </div>
                <div className="gcr-banner-mark">🌾</div>
              </section>

              <section className="gcr-stats">
                <article className="gcr-stat-card">
                  <span className="gcr-stat-icon">▦</span>
                  <p>Total products</p>
                  <strong>{loading ? '—' : products.length}</strong>
                  <small>Products in your catalog</small>
                </article>

                <article className="gcr-stat-card">
                  <span className="gcr-stat-icon available">✓</span>
                  <p>Available</p>
                  <strong>{loading ? '—' : availableCount}</strong>
                  <small>Ready for customers</small>
                </article>

                <article className="gcr-stat-card">
                  <span className="gcr-stat-icon warning">◷</span>
                  <p>Low stock</p>
                  <strong>{loading ? '—' : lowStockCount}</strong>
                  <small>At or below the stock threshold</small>
                </article>
              </section>

              <section className="gcr-catalog-panel">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">YOUR CATALOG</span>
                    <h2>Rice products</h2>
                    <p>Manage the products customers see on your website.</p>
                  </div>

                  <button
                    className="gcr-primary-button"
                    onClick={() => selectPage('add')}
                  >
                    + Add product
                  </button>
                </div>

                <div className="gcr-search-area">
                  <input
                    type="search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="⌕  Search product or category..."
                  />
                  <span>{filteredProducts.length} products</span>
                </div>

                {loading ? (
                  <p className="gcr-message">Loading your products...</p>
                ) : error ? (
                  <p className="gcr-message error">{error}</p>
                ) : filteredProducts.length === 0 ? (
                  <p className="gcr-message">No products found.</p>
                ) : (
                  <div className="gcr-product-table-wrap">
                    <table className="gcr-product-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Retail / kg</th>
                          <th>Wholesale / sack</th>
                          <th>Stock</th>
                          <th>Availability</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map(product => (
                          <tr key={product.id}>
                            <td>
                              <div className="gcr-product-name">
                                <img
                                  src={imagePath(product.image)}
                                  alt={product.name}
                                  onError={e => {
                                    e.currentTarget.src =
                                      '/images/placeholder.svg'
                                  }}
                                />
                                <div>
                                  <strong>{product.name}</strong>
                                  <small>{product.category || 'Rice'}</small>
                                </div>
                              </div>
                            </td>
                            <td>{money(product.retail_price)}</td>
                            <td>
                              {product.wholesale_price == null
                                ? '—'
                                : money(product.wholesale_price)}
                            </td>
                            <td>
                              {Number(product.stock_kg || 0).toLocaleString(
                                'en-PH'
                              )} kg
                            </td>
                            
<td>
  <div className="gcr-availability-control">
    <span
      className={
        product.availability === 'available'
          ? 'gcr-status available'
          : 'gcr-status unavailable'
      }
    >
      {product.availability === 'available'
        ? 'Available'
        : 'Unavailable'}
    </span>

    <button
      type="button"
      className="gcr-availability-toggle"
      onClick={() => toggleProductAvailability(product)}
      disabled={updatingAvailability === product.id}
    >
      {updatingAvailability === product.id
        ? 'Updating...'
        : product.availability === 'available'
          ? 'Turn Off'
          : 'Turn On'}
    </button>
  </div>
</td>

                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {activePage === 'orders' && (
            <>
              <section className="gcr-banner">
                <div>
                  <span className="gcr-eyebrow">CUSTOMER ORDERS</span>
                  <h2>Manage incoming rice orders.</h2>
                  <p>Review orders and update their progress.</p>
                </div>
                <div className="gcr-banner-mark">🛒</div>
              </section>

              <section className="gcr-order-summary">
                {['pending', 'confirmed', 'preparing', 'ready', 'completed'].map(status => (
                  <article className="gcr-order-summary-card" key={status}>
                    <span>{statusLabels[status]}</span>
                    <strong>
                      {orders.filter(order => order.status === status).length}
                    </strong>
                  </article>
                ))}
              </section>

              <section className="gcr-catalog-panel">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">ORDER MANAGEMENT</span>
                    <h2>Customer orders</h2>
                    <p>Review customer details and process their orders.</p>
                  </div>

                  <button
                    className="gcr-primary-button"
                    onClick={() => setRefreshOrders(value => value + 1)}
                    disabled={ordersLoading}
                  >
                    {ordersLoading ? 'Refreshing...' : '↻ Refresh orders'}
                  </button>
                </div>

                <div className="gcr-search-area gcr-order-search">
                  <input
                    type="search"
                    placeholder="Search order number, customer, or phone..."
                    value={orderSearch}
                    onChange={e => setOrderSearch(e.target.value)}
                  />

                  <select
                    value={orderFilter}
                    onChange={e => setOrderFilter(e.target.value)}
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="preparing">Preparing</option>
                    <option value="ready">Ready</option>
                    <option value="completed">Completed</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <span>{filteredOrders.length} orders</span>
                </div>

                {ordersLoading ? (
                  <p className="gcr-message">Loading customer orders...</p>
                ) : ordersError ? (
                  <p className="gcr-message error">{ordersError}</p>
                ) : filteredOrders.length === 0 ? (
                  <p className="gcr-message">No customer orders found.</p>
                ) : (
                  <div className="gcr-orders-list">
                    {filteredOrders.map(order => (
                      <article className="gcr-order-card" key={order.id}>
                        <div className="gcr-order-heading">
                          <div>
                            <span className="gcr-eyebrow">ORDER NUMBER</span>
                            <h3>{order.order_number}</h3>
                            <small>{formatDate(order.created_at)}</small>
                          </div>

                          <span className={`gcr-order-status ${order.status}`}>
                            {statusLabels[order.status] || order.status}
                          </span>
                        </div>

                        <div className="gcr-order-customer">
                          <div>
                            <strong>{order.customer_name}</strong>
                            <span>☎ {order.customer_phone}</span>
                            <span>✉ {order.customer_email || 'No email provided'}</span>
                          </div>

                          <div>
                            <strong>
                              {order.fulfillment_method === 'delivery'
                                ? '🚚 Delivery'
                                : '🏪 Store pickup'}
                            </strong>
                            {order.fulfillment_method === 'delivery' && (
                              <span>{order.delivery_address || 'No address provided'}</span>
                            )}
                          </div>
                        </div>

                        <div className="gcr-order-items">
                          <strong>Ordered products</strong>

                          {itemsForOrder(order.id).length === 0 ? (
                            <p>No order items found.</p>
                          ) : (
                            itemsForOrder(order.id).map(item => (
                              <div className="gcr-order-item" key={item.id}>
                                <span>
                                  {item.product_name}
                                  <small>
                                    {item.order_type === 'wholesale'
                                      ? `${item.quantity} sack(s)`
                                      : `${item.quantity} kg`}
                                  </small>
                                </span>
                                <strong>{money(item.line_total)}</strong>
                              </div>
                            ))
                          )}
                        </div>

                        {order.customer_notes && (
                          <div className="gcr-order-notes">
                            <strong>Customer notes:</strong> {order.customer_notes}
                          </div>
                        )}

                        
<div className="gcr-order-footer">
  <div className="gcr-order-total-breakdown">
    <div>
      <span>Subtotal</span>
      <strong>{money(order.subtotal)}</strong>
    </div>

    {Number(order.points_redeemed || 0) > 0 && (
      <>
        <div>
          <span>Points redeemed</span>
          <strong>{Number(order.points_redeemed).toLocaleString('en-PH')} points</strong>
        </div>

        <div>
          <span>Loyalty discount</span>
          <strong className="gcr-loyalty-discount">
            -{money(order.loyalty_discount)}
          </strong>
        </div>
      </>
    )}

    <div className="gcr-order-final-total">
      <span>
        {order.status === 'completed'
          ? 'Final total'
          : 'Amount to collect'}
      </span>
      <strong>
        {money(
          Math.max(
            0,
            Number(order.subtotal || 0) -
            Number(order.loyalty_discount || 0)
          )
        )}
      </strong>
    </div>
  </div>

  {renderOrderActions(order)}
</div>

                      </article>
                    ))}
                  </div>
                )}
              </section>

              {orderMessage && (
                <p className="gcr-order-success">{orderMessage}</p>
              )}
            </>
          )}

          {activePage === 'add' && (
            <>
              <section className="gcr-banner">
                <div>
                  <span className="gcr-eyebrow">PRODUCT MANAGEMENT</span>
                  <h2>Add a rice product to your catalog.</h2>
                  <p>Enter the product details and pricing that customers will see on your website.</p>
                </div>
                <div className="gcr-banner-mark">＋</div>
              </section>

              <section className="gcr-catalog-panel gcr-add-product-panel">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">NEW CATALOG ITEM</span>
                    <h2>Product information</h2>
                    <p>Fields marked with * are required.</p>
                  </div>
                  <button type="button" className="gcr-secondary-button" onClick={() => setActivePage('inventory')}>
                    ← Back to inventory
                  </button>
                </div>

                <form className="gcr-add-product-form" onSubmit={handleAddProduct}>
                  <div className="gcr-add-product-grid">
                    <label className="gcr-add-product-wide">
                      Product name *
                      <input
                        value={newProduct.name}
                        onChange={e => updateNewProduct('name', e.target.value)}
                        placeholder="Example: Premium Jasmine Rice"
                        required
                        maxLength="100"
                      />
                    </label>

                    <label>
                      Category
                      <input
                        value={newProduct.category}
                        onChange={e => updateNewProduct('category', e.target.value)}
                        placeholder="Rice"
                        maxLength="50"
                      />
                    </label>

                    <label>
                      Availability
                      <select value={newProduct.availability} onChange={e => updateNewProduct('availability', e.target.value)}>
                        <option value="available">Available</option>
                        <option value="unavailable">Unavailable</option>
                      </select>
                    </label>

                    <label className="gcr-add-product-wide">
                      Description
                      <textarea
                        value={newProduct.description}
                        onChange={e => updateNewProduct('description', e.target.value)}
                        placeholder="Describe this rice product (optional)"
                        rows="3"
                        maxLength="500"
                      />
                    </label>

                    <div className="gcr-add-product-subheading">Pricing</div>
                    <label>
                      Retail price per kg (₱) *
                      <input type="number" min="0.01" step="0.01" value={newProduct.retail_price} onChange={e => updateNewProduct('retail_price', e.target.value)} placeholder="e.g. 45.00" required />
                    </label>
                    <label>
                      Wholesale price per sack (₱) *
                      <input type="number" min="0.01" step="0.01" value={newProduct.wholesale_price} onChange={e => updateNewProduct('wholesale_price', e.target.value)} placeholder="e.g. 1100.00" required />
                    </label>
                    <label>
                      Sack weight (kg) *
                      <input type="number" min="0.01" step="0.01" value={newProduct.sack_weight_kg} onChange={e => updateNewProduct('sack_weight_kg', e.target.value)} required />
                    </label>

                    <div className="gcr-add-product-subheading">Inventory</div>
                    <label>
                      Initial stock (kg) *
                      <input type="number" min="0" step="0.01" value={newProduct.stock_kg} onChange={e => updateNewProduct('stock_kg', e.target.value)} required />
                    </label>
                    <label>
                      Low-stock alert threshold (kg) *
                      <input type="number" min="0" step="0.01" value={newProduct.low_stock_threshold_kg} onChange={e => updateNewProduct('low_stock_threshold_kg', e.target.value)} required />
                    </label>

                    <label className="gcr-add-product-wide">
                      Product photo (optional, maximum 5 MB)
                      <input type="file" accept="image/*" onChange={e => setNewProductImage(e.target.files?.[0] || null)} />
                      {newProductImage && <small className="gcr-add-product-file">Selected: {newProductImage.name}</small>}
                    </label>
                  </div>

                  <div className="gcr-add-product-note">
                    <strong>Before saving:</strong> Double-check the prices, sack weight, and starting stock. The product will be added to your existing catalog.
                  </div>

                  {addProductError && <p className="gcr-stock-error">{addProductError}</p>}
                  {addProductMessage && <p className="gcr-stock-success">{addProductMessage}</p>}

                  <div className="gcr-add-product-actions">
                    <button type="button" className="gcr-secondary-button" onClick={() => setActivePage('inventory')} disabled={addProductSaving}>
                      Cancel
                    </button>
                    <button type="submit" className="gcr-primary-button" disabled={addProductSaving}>
                      {addProductSaving ? 'Saving product...' : 'Save new product'}
                    </button>
                  </div>
                </form>
              </section>
            </>
          )}

          {activePage === 'pos' && (
            <>
              <section className="gcr-banner">
                <div>
                  <span className="gcr-eyebrow">SALES MANAGEMENT</span>
                  <h2>Record a store sale.</h2>
                  <p>Select rice products, calculate the total, and record payment.</p>
                </div>
                <div className="gcr-banner-mark">₱</div>
              </section>

              <form className="gcr-catalog-panel gcr-pos-panel" onSubmit={submitPosSale}>
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">NEW TRANSACTION</span>
                    <h2>Point of Sale</h2>
                    <p>Choose one sale type for all products in this transaction.</p>
                  </div>
                </div>

                <div className="gcr-pos-type">
                  <label>
                    Sale type
                    <select
                      value={saleType}
                      onChange={e => {
                        setSaleType(e.target.value)
                        setCart([])
                        setPosError('')
                      }}
                      disabled={posSaving}
                    >
                      <option value="retail">Retail — per kilogram</option>
                      <option value="wholesale">Wholesale — per 25kg sack</option>
                    </select>
                  </label>
                  <label>
                    Payment method
                    <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} disabled={posSaving}>
                      <option value="cash">Cash</option>
                      <option value="gcash">GCash</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                </div>
<div className="gcr-pos-type">
  <label>
    Customer (optional)
    <select
      value={selectedPosCustomer}
onChange={e => {
  setSelectedPosCustomer(e.target.value)
  setPointsToRedeem('0')
}}
      disabled={posSaving || posCustomersLoading}
    >
      <option value="">Walk-in customer — No loyalty points</option>

      {posCustomers.map(customer => (
        <option key={customer.id} value={customer.id}>
          {customer.full_name} — {customer.phone} ({customer.points_balance || 0} points)
        </option>
      ))}
    </select>
  </label>
</div>
{selectedPosCustomer && (
  <div className="gcr-pos-type">
    <label>
      Redeem loyalty points
      <select
        value={pointsToRedeem}
        onChange={e => setPointsToRedeem(e.target.value)}
        disabled={posSaving || maxRedeemablePoints === 0}
      >
        <option value="0">Do not redeem points</option>
        {Array.from(
          { length: maxRedeemablePoints / 50 },
          (_, index) => (index + 1) * 50
        ).map(points => (
          <option key={points} value={points}>
            {points} points — ₱{(points / 50) * 20} discount
          </option>
        ))}
      </select>
    </label>
    <p>
      Available: {selectedCustomerData?.points_balance || 0} points
    </p>
  </div>
)}
                <div className="gcr-pos-add-row">
                  <label>
                    Rice product
                    <select value={posProduct} onChange={e => setPosProduct(e.target.value)} disabled={posSaving}>
                      <option value="">Choose a product</option>
                      {products.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.name} — {Number(product.stock_kg || 0).toLocaleString('en-PH')} kg available
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {saleType === 'retail' ? 'Quantity (kg)' : 'Quantity (sacks)'}
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={posQuantity}
                      onChange={e => setPosQuantity(e.target.value)}
                      disabled={posSaving}
                    />
                  </label>
                  <button type="button" className="gcr-primary-button" onClick={addPosItem} disabled={posSaving}>
                    + Add to sale
                  </button>
                </div>

                <div className="gcr-pos-cart">
                  <h3>Sale items</h3>
                  {cart.length === 0 ? (
                    <p className="gcr-message">No products added yet.</p>
                  ) : (
                    <div className="gcr-product-table-wrap">
                      <table className="gcr-product-table">
                        <thead>
                          <tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr>
                        </thead>
                        <tbody>
                          {cart.map(item => {
                            const product = products.find(row => Number(row.id) === Number(item.product_id))
                            if (!product) return null
                            const price = saleType === 'retail'
                              ? Number(product.retail_price || 0)
                              : Number(product.wholesale_price || 0)
                            const lineTotal = price * Number(item.quantity)
                            return (
                              <tr key={item.product_id}>
                                <td>{product.name}</td>
                                <td>{money(price)} {saleType === 'retail' ? '/ kg' : '/ sack'}</td>
                                <td>
                                  <input
                                    className="gcr-pos-quantity"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={item.quantity}
                                    onChange={e => changeCartQuantity(item.product_id, e.target.value)}
                                    disabled={posSaving}
                                  />
                                  <small>{saleType === 'retail' ? 'kg' : 'sack(s)'}</small>
                                </td>
                                <td>{money(lineTotal)}</td>
                                <td>
                                  <button type="button" className="gcr-danger-button" onClick={() => setCart(previous => previous.filter(row => row.product_id !== item.product_id))} disabled={posSaving}>
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>


<div className="gcr-pos-payment">
  <div className="gcr-pos-total">
    <span>Subtotal</span>
    <strong>{money(cartSubtotal)}</strong>
  </div>

  <div className="gcr-pos-total">
    <span>Loyalty discount</span>
    <strong>-{money(loyaltyDiscount)}</strong>
  </div>

  <div className="gcr-pos-total">
    <span>Final total</span>
    <strong>{money(finalTotal)}</strong>
  </div>

  <label>
    {paymentMethod === 'cash' ? 'Amount received (₱)' : 'Amount paid (₱)'}
    <input
      type="number"
      min={finalTotal}
      step="0.01"
      value={paymentMethod === 'cash' ? amountPaid : finalTotal || ''}
      onChange={e => setAmountPaid(e.target.value)}
      placeholder="Enter amount received"
      disabled={posSaving || paymentMethod !== 'cash'}
      required={paymentMethod === 'cash'}
    />
  </label>

  {paymentMethod === 'cash' && (
    <p className="gcr-pos-change">
      Change: <strong>
        {money(Math.max(0, Number(amountPaid || 0) - finalTotal))}
      </strong>
    </p>
  )}
</div>

                <label className="gcr-pos-notes">
                  Notes (optional)
                  <textarea value={saleNotes} onChange={e => setSaleNotes(e.target.value)} rows="2" placeholder="Optional transaction notes" disabled={posSaving} />
                </label>

                {posError && <p className="gcr-stock-error">{posError}</p>}
                {posMessage && <p className="gcr-stock-success">{posMessage}</p>}

                <button type="submit" className="gcr-primary-button" disabled={posSaving || cart.length === 0}>
                  {posSaving ? 'Saving sale...' : 'Complete and save sale'}
                </button>
                <p className="gcr-pos-warning">Saving a sale permanently records the transaction and deducts the sold quantity from inventory.</p>
              </form>

              <section className="gcr-catalog-panel gcr-pos-history">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">RECENT TRANSACTIONS</span>
                    <h2>Sales history</h2>
                    <p>Latest 30 recorded POS sales.</p>
                  </div>
                  <button type="button" className="gcr-primary-button" onClick={loadSalesHistory} disabled={salesHistoryLoading}>
                    {salesHistoryLoading ? 'Refreshing...' : '↻ Refresh sales'}
                  </button>
                </div>
                {salesHistoryLoading ? (
                  <p className="gcr-message">Loading sales history...</p>
                ) : salesHistory.length === 0 ? (
                  <p className="gcr-message">No POS sales recorded yet.</p>
                ) : (
                  <div className="gcr-product-table-wrap">
                    <table className="gcr-product-table">
                     <thead>
  <tr>
    <th>Date</th>
    <th>Receipt</th>
    <th>Type</th>
    <th>Payment</th>
    <th>Total</th>
    <th>Paid</th>
    <th>Change</th>
    <th>Action</th>
  </tr>
</thead>
                      <tbody>
                        {salesHistory.map(sale => (
                          <tr key={sale.id}>
                            <td>{formatDate(sale.created_at)}</td>
                            <td>{sale.receipt_number}</td>
                            <td>{sale.transaction_type === 'wholesale' ? 'Wholesale' : 'Retail'}</td>
                            <td>{sale.payment_method === 'bank_transfer' ? 'Bank transfer' : sale.payment_method.toUpperCase()}</td>
                            <td>{money(sale.total_amount)}</td>
                            <td>{money(sale.amount_paid)}</td>
                            <td>{money(sale.change_amount)}</td>
                            <td>
  <button
    type="button"
    className="gcr-secondary-button"
    onClick={() => openReceipt(sale)}
    disabled={receiptLoading}
  >
    Reprint
  </button>
</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {activePage === 'reports' && (
            <>
              <section className="gcr-banner">
                <div>
                  <span className="gcr-eyebrow">BUSINESS PERFORMANCE</span>
                  <h2>Understand how your rice business is doing.</h2>
                  <p>Review recorded sales, transaction types, and product performance.</p>
                </div>
                <div className="gcr-banner-mark">📊</div>
              </section>

              <section className="gcr-catalog-panel gcr-report-panel">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">SALES OVERVIEW</span>
                    <h2>Sales performance</h2>
                    <p>Figures are based on transactions recorded in your sales table.</p>
                  </div>
                  <div className="gcr-report-controls">
                    <select value={reportRange} onChange={e => setReportRange(e.target.value)}>
                      <option value="7">Last 7 days</option>
                      <option value="30">Last 30 days</option>
                      <option value="90">Last 90 days</option>
                      <option value="all">All time</option>
                    </select>
                    <button className="gcr-secondary-button" onClick={exportReportsCsv} disabled={reportsLoading}>
                      ↓ Export CSV
                    </button>
                    <button className="gcr-primary-button" onClick={loadReports} disabled={reportsLoading}>
                      {reportsLoading ? 'Refreshing...' : '↻ Refresh reports'}
                    </button>
                  </div>
                </div>

                {reportsLoading ? (
                  <p className="gcr-message">Loading sales reports...</p>
                ) : reportsError ? (
                  <p className="gcr-message error">{reportsError}</p>
                ) : (
                  <>
                    <div className="gcr-report-stats">
                      <article className="gcr-report-stat">
                        <span>Total sales revenue</span><strong>{money(reportRevenue)}</strong><small>For selected period</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Transactions</span><strong>{filteredReportSales.length}</strong><small>Recorded sales</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Retail transactions</span><strong>{retailSalesCount}</strong><small>Per-kilogram sales</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Wholesale transactions</span><strong>{wholesaleSalesCount}</strong><small>Per-sack sales</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Recorded expenses</span><strong>{money(reportExpenseTotal)}</strong><small>{filteredReportExpenses.length} expense entries</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Revenue after expenses</span><strong>{money(estimatedNetAfterExpenses)}</strong><small>Revenue minus recorded expenses only</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Registered customers</span><strong>{reportCustomerCount}</strong><small>Customer accounts</small>
                      </article>
                      <article className="gcr-report-stat">
                        <span>Stock received</span><strong>{stockInKg.toLocaleString('en-PH')} kg</strong><small>{filteredReportMovements.length} movement records</small>
                      </article>
                    </div>

                    <div className="gcr-report-grid">
                      <section className="gcr-report-card">
                        <div className="gcr-report-card-heading">
                          <div><span className="gcr-eyebrow">RECENT TREND</span><h3>Daily sales</h3></div>
                          <small>Last 7 days</small>
                        </div>
                        {dailyReportTotals.every(day => day.total === 0) ? (
                          <p className="gcr-message">No sales recorded in the last 7 days.</p>
                        ) : (
                          <div className="gcr-report-bars">
                            {dailyReportTotals.map(day => (
                              <div className="gcr-report-bar-column" key={day.label}>
                                <strong>{day.total ? money(day.total) : '₱0'}</strong>
                                <div className="gcr-report-bar-track">
                                  <div className="gcr-report-bar" style={{ height: `${Math.max(day.total / maxDailyReportTotal * 100, day.total ? 5 : 0)}%` }} />
                                </div>
                                <span>{day.label}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="gcr-report-card">
                        <div className="gcr-report-card-heading">
                          <div><span className="gcr-eyebrow">PRODUCT PERFORMANCE</span><h3>Best-selling products</h3></div>
                        </div>
                        {bestSellingProducts.length === 0 ? (
                          <p className="gcr-message">No product sales found for this period.</p>
                        ) : (
                          <div className="gcr-best-sellers">
                            {bestSellingProducts.map((item, index) => (
                              <div className="gcr-best-seller" key={item.name}>
                                <span className="gcr-best-seller-rank">{index + 1}</span>
                                <div><strong>{item.name}</strong><small>{item.quantityKg.toLocaleString('en-PH')} kg sold</small></div>
                                <b>{money(item.revenue)}</b>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>

                    <div className="gcr-report-grid">
                      <section className="gcr-report-card">
                        <div className="gcr-report-card-heading">
                          <div><span className="gcr-eyebrow">COST TRACKING</span><h3>Recorded expenses</h3></div>
                          <strong>{money(reportExpenseTotal)}</strong>
                        </div>
                        {filteredReportExpenses.length === 0 ? (
                          <p className="gcr-message">No expenses recorded for this period.</p>
                        ) : (
                          <div className="gcr-best-sellers">
                            {filteredReportExpenses.slice(0, 8).map(expense => (
                              <div className="gcr-best-seller" key={expense.id}>
                                <span className="gcr-best-seller-rank">₱</span>
                                <div>
                                  <strong>{expense.category}</strong>
                                  <small>{expense.expense_date} · {expense.description || 'No description'}</small>
                                </div>
                                <b>{money(expense.amount)}</b>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="gcr-report-card">
                        <div className="gcr-report-card-heading">
                          <div><span className="gcr-eyebrow">INVENTORY ACTIVITY</span><h3>Stock movement summary</h3></div>
                        </div>
                        <div className="gcr-best-sellers">
                          <div className="gcr-best-seller">
                            <span className="gcr-best-seller-rank">+</span>
                            <div><strong>Stock received</strong><small>Recorded stock-in quantity</small></div>
                            <b>{stockInKg.toLocaleString('en-PH')} kg</b>
                          </div>
                          <div className="gcr-best-seller">
                            <span className="gcr-best-seller-rank">−</span>
                            <div><strong>Stock withdrawn / sold</strong><small>Stock-out and sale movements</small></div>
                            <b>{stockOutKg.toLocaleString('en-PH')} kg</b>
                          </div>
                          <div className="gcr-best-seller">
                            <span className="gcr-best-seller-rank">#</span>
                            <div><strong>Movement entries</strong><small>For selected period</small></div>
                            <b>{filteredReportMovements.length}</b>
                          </div>
                        </div>
                      </section>
                    </div>

                    <section className="gcr-report-card gcr-report-transactions">
                      <div className="gcr-report-card-heading">
                        <div><span className="gcr-eyebrow">TRANSACTION RECORDS</span><h3>Recent sales</h3></div>
                        <small>{filteredReportSales.length} transactions in selected period</small>
                      </div>
                      {filteredReportSales.length === 0 ? (
                        <p className="gcr-message">No sales found for this period.</p>
                      ) : (
                        <div className="gcr-product-table-wrap">
                          <table className="gcr-product-table">
                            <thead><tr><th>Date</th><th>Receipt</th><th>Type</th><th>Payment</th><th>Total</th></tr></thead>
                            <tbody>
                              {filteredReportSales.slice(0, 50).map(sale => (
                                <tr key={sale.id}>
                                  <td>{formatDate(sale.created_at)}</td>
                                  <td>{sale.receipt_number}</td>
                                  <td>{sale.transaction_type === 'wholesale' ? 'Wholesale' : 'Retail'}</td>
                                  <td>{sale.payment_method === 'bank_transfer' ? 'Bank transfer' : (sale.payment_method || '').toUpperCase()}</td>
                                  <td>{money(sale.total_amount)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </>
                )}
              </section>
            </>
          )}

          {activePage === 'stock' && (
            <>
              <section className="gcr-banner">
                <div>
                  <span className="gcr-eyebrow">INVENTORY MANAGEMENT</span>
                  <h2>Manage your rice stock.</h2>
                  <p>Record new deliveries and stock withdrawals.</p>
                </div>
                <div className="gcr-banner-mark">📦</div>
              </section>

              <section className="gcr-catalog-panel gcr-current-stock-panel">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">CURRENT INVENTORY</span>
                    <h2>Stock available now</h2>
                    <p>These are the latest quantities recorded for each rice product.</p>
                  </div>
                  <button
                    className="gcr-primary-button"
                    onClick={async () => {
                      const { data, error } = await supabase
                        .from('products')
                        .select('*')
                        .order('id', { ascending: true })
                      if (error) setStockError(error.message)
                      else setProducts(data || [])
                    }}
                  >
                    ↻ Refresh stock
                  </button>
                </div>

                <div className="gcr-current-stock-grid">
                  {products.map(product => (
                    <article className="gcr-current-stock-card" key={product.id}>
                      <span>{product.name}</span>
                      <strong>{Number(product.stock_kg || 0).toLocaleString('en-PH')} kg</strong>
                      <small>Current stock</small>
                    </article>
                  ))}
                </div>
              </section>

              <section className="gcr-catalog-panel gcr-stock-panel">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">STOCK MOVEMENT</span>
                    <h2>Record stock movement</h2>
                    <p>Choose a product and enter the quantity in kilograms.</p>
                  </div>
                </div>

                <form className="gcr-stock-form" onSubmit={handleStockSubmit}>
                  <label>
                    Movement type
                    <select value={stockType} onChange={e => setStockType(e.target.value)}>
                      <option value="stock_in">Stock In — New delivery</option>
                      <option value="stock_out">Stock Out — Withdrawal</option>
                    </select>
                  </label>

                  <label>
                    Select rice product
                    <select
                      value={stockProduct}
                      onChange={e => setStockProduct(e.target.value)}
                      required
                    >
                      <option value="">Choose a product</option>
                      {products.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.name} — {Number(product.stock_kg || 0).toLocaleString('en-PH')} kg available
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Quantity (kg)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={stockQuantity}
                      onChange={e => setStockQuantity(e.target.value)}
                      placeholder="Enter quantity in kilograms"
                      required
                    />
                  </label>

                  <label>
                    Notes (optional)
                    <textarea
                      value={stockNotes}
                      onChange={e => setStockNotes(e.target.value)}
                      placeholder="Example: New rice delivery"
                      rows="3"
                    />
                  </label>

                  {stockError && <p className="gcr-stock-error">{stockError}</p>}
                  {stockMessage && <p className="gcr-stock-success">{stockMessage}</p>}

                  <button type="submit" className="gcr-primary-button" disabled={stockSaving}>
                    {stockSaving ? 'Saving...' : 'Save stock movement'}
                  </button>
                </form>
              </section>

              <section className="gcr-catalog-panel gcr-stock-history">
                <div className="gcr-panel-heading">
                  <div>
                    <span className="gcr-eyebrow">RECENT ACTIVITY</span>
                    <h2>Inventory movement history</h2>
                    <p>Latest 50 stock movements.</p>
                  </div>
                  <button
                    className="gcr-primary-button"
                    onClick={loadStockMovements}
                    disabled={stockLoading}
                  >
                    {stockLoading ? 'Refreshing...' : '↻ Refresh'}
                  </button>
                </div>

                {stockLoading ? (
                  <p className="gcr-message">Loading stock history...</p>
                ) : stockError && movements.length === 0 ? (
                  <p className="gcr-message error">{stockError}</p>
                ) : movements.length === 0 ? (
                  <p className="gcr-message">No stock movements recorded yet.</p>
                ) : (
                  <div className="gcr-product-table-wrap">
                    <table className="gcr-product-table">
                      <thead>
                        <tr>
                          <th>Date</th><th>Product</th><th>Movement</th>
                          <th>Quantity</th><th>Previous stock</th><th>New stock</th><th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {movements.map(movement => {
                          const product = products.find(item => Number(item.id) === Number(movement.product_id))
                          return (
                            <tr key={movement.id}>
                              <td>{formatDate(movement.created_at)}</td>
                              <td>{product?.name || `Product #${movement.product_id}`}</td>
                              <td>{movement.movement_type === 'stock_in' ? 'Stock In' : movement.movement_type === 'stock_out' ? 'Stock Out' : movement.movement_type}</td>
                              <td>{Number(movement.quantity_kg).toLocaleString('en-PH')} kg</td>
                              <td>{Number(movement.previous_stock_kg).toLocaleString('en-PH')} kg</td>
                              <td>{Number(movement.new_stock_kg).toLocaleString('en-PH')} kg</td>
                              <td>{movement.notes || '—'}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
{activePage === 'expenses' && (
  <ExpenseManagement />
)}
{activePage === 'loyalty' && (
  <CustomerLoyalty />
)}
          {activePage !== 'inventory' && activePage !== 'orders' && activePage !== 'stock' && activePage !== 'pos' && activePage !== 'reports' 
          && activePage !== 'add' && activePage !== 'expenses' && activePage !== 'loyalty' && (
            <section className="gcr-coming-soon">
              <span className="gcr-eyebrow">GCRICE MANAGEMENT</span>
              <h2>
                {activePage === 'add'
                  ? 'Add a new product'
                  : navigation.find(item => item.id === activePage)?.label}
              </h2>
              <p>
                This section is next in our build. Your existing database
                information is preserved.
              </p>
              <button
                className="gcr-secondary-button"
                onClick={() => setActivePage('inventory')}
              >
                ← Back to Product Inventory
              </button>
            </section>
          )}
        </div>
      </main>
            {selectedReceipt && (
        <ReceiptPrint
          sale={selectedReceipt}
          items={selectedReceiptItems}
          onClose={() => {
            setSelectedReceipt(null)
            setSelectedReceiptItems([])
          }}
        />
      )}

      {receiptLoading && (
        <p className="gcr-message">Loading receipt...</p>
      )}

      {receiptError && (
        <p className="gcr-stock-error">{receiptError}</p>
      )}
    </div>
  )
}
