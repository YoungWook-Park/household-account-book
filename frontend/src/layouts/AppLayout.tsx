import { NavLink, Outlet } from 'react-router-dom'
import { useUserId } from '../state/userIdContext'

export default function AppLayout() {
  const { userId, setUserId } = useUserId()

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="logo">MoneyBook</h1>
        </div>

        <nav className="nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-item nav-item--active' : 'nav-item')}
          >
            대시보드
          </NavLink>
          <NavLink
            to="/transactions"
            className={({ isActive }) => (isActive ? 'nav-item nav-item--active' : 'nav-item')}
          >
            거래
          </NavLink>
          <NavLink
            to="/accounts"
            className={({ isActive }) => (isActive ? 'nav-item nav-item--active' : 'nav-item')}
          >
            계정
          </NavLink>
          <NavLink
            to="/categories"
            className={({ isActive }) => (isActive ? 'nav-item nav-item--active' : 'nav-item')}
          >
            카테고리
          </NavLink>
        </nav>

        <div className="sidebar-user">
          <label className="sidebar-user-label">
            UserId
            <input
              className="input"
              type="number"
              min={1}
              value={userId}
              onChange={(e) => setUserId(Number(e.target.value))}
            />
          </label>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}

