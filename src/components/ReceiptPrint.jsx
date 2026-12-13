
function money(value) {
  return `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function ReceiptPrint({ sale, items, onClose }) {
  if (!sale) return null

  return (
    <div className="gcr-receipt-overlay">
      <div className="gcr-receipt-actions">
        <button
          type="button"
          className="gcr-primary-button"
          onClick={() => window.print()}
        >
          Print Receipt
        </button>

        <button
          type="button"
          className="gcr-secondary-button"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      <div className="gcr-receipt-paper">
        <header className="gcr-receipt-header">
          <h2>GCRICE</h2>
          <p>Catmon, Sta. Maria, Bulacan</p>
          <p>SALES RECEIPT</p>
        </header>

        <hr />

        <p>Receipt No.: {sale.receipt_number}</p>
        <p>Date: {new Date(sale.created_at).toLocaleString('en-PH')}</p>
        <p>Type: {sale.transaction_type === 'wholesale' ? 'Wholesale' : 'Retail'}</p>
        <p>Payment: {sale.payment_method === 'bank_transfer' ? 'Bank transfer' : sale.payment_method.toUpperCase()}</p>

        <hr />

        <strong>ITEMS</strong>

        {items.map(item => (
          <div className="gcr-receipt-item" key={item.id}>
            <div>
              <strong>{item.product_name}</strong>
              <small>
                {Number(item.quantity_kg).toLocaleString('en-PH')} kg
              </small>
            </div>
            <span>{money(item.line_total)}</span>
          </div>
        ))}

        <hr />

        <div className="gcr-receipt-total">
          <strong>TOTAL</strong>
          <strong>{money(sale.total_amount)}</strong>
        </div>

        <div className="gcr-receipt-item">
          <span>Amount paid</span>
          <span>{money(sale.amount_paid)}</span>
        </div>

        <div className="gcr-receipt-item">
          <span>Change</span>
          <span>{money(sale.change_amount)}</span>
        </div>

        <hr />

        <p className="gcr-receipt-thanks">
          Thank you for shopping at GCRICE!
        </p>
      </div>
    </div>
  )
}
