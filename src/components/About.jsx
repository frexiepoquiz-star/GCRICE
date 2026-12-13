export default function About({ paragraphs, storeName }) {
  return (
    <section id="about" className="section section--tint">
      <div className="container about">
        <h2>About {storeName}</h2>
        <div className="about__text">
          {paragraphs.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </div>
      </div>
    </section>
  )
}
