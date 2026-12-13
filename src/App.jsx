
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import Catalog from './components/Catalog.jsx'
import About from './components/About.jsx'
import Contact from './components/Contact.jsx'
import Footer from './components/Footer.jsx'
import AdminAccess from './components/AdminAccess.jsx'
import AdminDashboard from './components/AdminDashboard.jsx'

import CustomerRegister from './components/CustomerRegister.jsx'
import CustomerLogin from './components/CustomerLogin.jsx'
import CustomerAccount from './components/CustomerAccount.jsx'

import { siteInfo } from './data/siteInfo.js'

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'

  if (path === '/admin/dashboard') {
    return <AdminDashboard />
  }

  if (path.startsWith('/admin')) {
    return <AdminAccess />
  }

  if (path === '/register') {
    return <CustomerRegister />
  }

  if (path === '/login') {
    return <CustomerLogin />
  }

  if (path === '/account') {
    return <CustomerAccount />
  }

  return (
    <>
      <a className="skip-link" href="#products">
        Skip to products
      </a>
      <Header storeName={siteInfo.storeName} />
      <main>
        <Hero info={siteInfo} />
        <Catalog />
        <About paragraphs={siteInfo.about} storeName={siteInfo.storeName} />
        <Contact info={siteInfo} />
      </main>
      <Footer info={siteInfo} />
    </>
  )
}
