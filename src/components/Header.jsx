
import { useState } from 'react'
import Logo from './Logo.jsx'

const links = [
  { href: '#home', label: 'Home' },
  { href: '#products', label: 'Our Products' },
  { href: '#about', label: 'About Us' },
  { href: '#contact', label: 'Contact' },
]

export default function Header({ storeName }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <header className="header">
      <div className="container header__inner">
        <a href="#home" className="header__brand" onClick={close} aria-label={`${storeName} - home`}>
          <Logo name={storeName} />
        </a>

        <nav
          id="site-nav"
          className={`nav${open ? ' nav--open' : ''}`}
          aria-label="Main navigation"
        >
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={close}>{l.label}</a>
              </li>
            ))}
          </ul>

          <a href="/login" className="btn btn--green nav__cta" onClick={close}>
            Log In
          </a>

          <a href="/register" className="btn btn--gold nav__cta" onClick={close}>
            Create Account
          </a>

          <a href="#products" className="btn btn--gold nav__cta" onClick={close}>
            Browse Products
          </a>
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <span className="menu-toggle__bars" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
