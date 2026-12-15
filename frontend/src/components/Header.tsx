import { Link } from 'react-router'

export default function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">
          Tech<span>Store</span>
        </Link>

        <nav className="navigation">
          <Link to="/">Каталог</Link>
        </nav>

        <div className="header-label">
          Интернет-магазин электроники
        </div>
      </div>
    </header>
  )
}
