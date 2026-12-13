// Text-based logo: a small grain mark + the store name.
export default function Logo({ name, light = false }) {
  return (
    <span className={`logo${light ? ' logo--light' : ''}`}>
      <svg className="logo__mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" />
        <g transform="translate(32 32)">
          <ellipse className="g1" rx="6" ry="15" transform="rotate(-35) translate(-8 0)" />
          <ellipse className="g1" rx="6" ry="15" transform="rotate(35) translate(8 0)" />
          <ellipse className="g2" rx="6" ry="15" transform="translate(0 2)" />
        </g>
      </svg>
      <span className="logo__name">{name}</span>
    </span>
  )
}
