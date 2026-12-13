import Logo from './Logo.jsx'

export default function Footer({ info }) {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo name={info.storeName} light />
          {info.address && <p>{info.address}</p>}
          {info.phone && <p>{info.phone}</p>}
        </div>

        <nav aria-label="Footer navigation">
          <ul>
            <li><a href="#home">Home</a></li>
            <li><a href="#products">Our Products</a></li>
            <li><a href="#about">About Us</a></li>
            <li><a href="#contact">Contact</a></li>
            <li><a href="/admin">Owner Login ↗</a></li>
          </ul>
        </nav>
      </div>

      <p className="footer__copy">
        © {new Date().getFullYear()} {info.storeName}. All rights reserved.
      </p>
    </footer>
  )
}