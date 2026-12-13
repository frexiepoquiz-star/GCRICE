
import { formatPeso, imageUrl, availabilityLabels } from '../utils/format.js'

export default function ProductCard({ product, onSelect }) {
  const kg = formatPeso(product.pricePerKg)
  const sack = formatPeso(product.pricePerSack)
const isOutOfStock = ['out', 'unavailable'].includes(
  product.availability?.toLowerCase()
)
  return (
    <li className="card">
      <button
        type="button"
        className="card__button"
        onClick={() => onSelect(product)}
        aria-label={`View details for ${product.name}`}
      >
        <div className="card__media">
          <img
            src={imageUrl(product.image)}
            alt={product.image ? product.name : `${product.name} (photo to be added)`}
            loading="lazy"
          />

          {product.isSample && (
            <span className="badge badge--sample">Sample</span>
          )}
        </div>

        <div className="card__body">
          <div className="card__top">
            <h3>{product.name}</h3>

            {product.availability && (
              <span className={`pill pill--${product.availability}`}>
                {availabilityLabels[product.availability] || product.availability}
              </span>
            )}
          </div>

          {product.description && (
            <p className="card__desc">{product.description}</p>
          )}


          <div className="card__price">
            {kg ? (
              <p className="price-main">
                <strong>{kg}</strong>
                <span>/kg</span>
              </p>
            ) : (
              <p className="price-missing">Price to be updated</p>
            )}

            {sack && (
              <p className="price-sack">
                {sack}
                {product.sackWeightKg
                  ? ` per ${product.sackWeightKg} kg sack`
                  : ' per sack'}
              </p>
            )}
          </div>

          <span className="card__more">View details</span>
        </div>
      </button>
    </li>
  )
}
