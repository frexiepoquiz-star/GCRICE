// A simple rice-bowl illustration drawn in SVG (no image files needed).
function BowlArt() {
  const grains = [
    [150, 118, -20], [185, 100, 15], [222, 108, -8], [258, 122, 25],
    [172, 132, 5], [208, 128, -25], [240, 138, 12], [196, 90, -5],
    [228, 92, 20], [160, 100, 30], [270, 108, -15],
  ]
  return (
    <svg className="hero__art" viewBox="0 0 420 320" role="img" aria-label="Illustration of a bowl of rice">
      <circle cx="210" cy="170" r="150" fill="#2a6046" />
      <circle cx="210" cy="170" r="150" fill="none" stroke="#d8b25e" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
      <path d="M100 160h220a110 110 0 0 1-220 0z" fill="#f3e6c4" />
      <path d="M100 160h220" stroke="#d8b25e" strokeWidth="4" />
      <path d="M118 160c12-52 52-72 92-72s80 20 92 72z" fill="#fffdf7" />
      <g fill="#f3e6c4" stroke="#d8c58f" strokeWidth="1.5">
        {grains.map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx="11" ry="4.5" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </g>
    </svg>
  )
}

export default function Hero({ info }) {
  return (
    <section id="home" className="hero">
      <div className="container hero__inner">
        <div className="hero__text">
          <h1>{info.heroHeadline}</h1>
          <p>{info.heroText}</p>
          <a href="#products" className="btn btn--gold btn--lg">
            Browse Our Rice Products
          </a>
        </div>
        <BowlArt />
      </div>
    </section>
  )
}
