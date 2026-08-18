import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { toggleTheme } from '../theme'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '🏠', end: true },
  { to: '/explore', label: 'Graph Explorer', icon: '🕸️' },
  { to: '/recalls', label: 'Recall Explorer', icon: '📢' },
  { to: '/search', label: 'Search', icon: '🔍' },
]

export default function Layout() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  const handleToggle = () => {
    const next = toggleTheme()
    setDark(next === 'dark')
  }

  return (
    <div className="min-h-dvh flex">
      <aside className="hidden md:flex w-60 shrink-0 flex-col gap-1 border-r border-steel-200 bg-white px-4 py-6 dark:border-night-800 dark:bg-night-800">
        <div className="mb-6 px-2">
          <p className="font-display text-xl font-bold tracking-tight text-steel-900 dark:text-white">
            Recall<span className="text-brand-500">Pulse</span>
          </p>
          <p className="text-xs text-steel-400 dark:text-steel-300">the car supply chain, as a graph</p>
        </div>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                  : 'text-steel-500 hover:bg-steel-50 hover:text-steel-800 dark:text-steel-300 dark:hover:bg-night-900'
              }`
            }
          >
            <span aria-hidden>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
        <button
          onClick={handleToggle}
          className="mt-auto flex w-full items-center gap-3 rounded-lg border border-steel-200 px-3 py-2.5 text-sm font-medium text-steel-500 transition-colors hover:bg-steel-50 dark:border-night-800 dark:text-steel-300 dark:hover:bg-night-900"
        >
          <span aria-hidden>{dark ? '🌙' : '☀️'}</span>
          <span className="capitalize">{dark ? 'night drive' : 'showroom'}</span>
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-steel-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-night-800 dark:bg-night-800/80 md:hidden">
          <p className="font-display text-lg font-bold text-steel-900 dark:text-white">
            Recall<span className="text-brand-500">Pulse</span>
          </p>
          <button
            onClick={handleToggle}
            className="rounded-lg border border-steel-200 px-2 py-1 text-sm dark:border-night-800 dark:text-steel-100"
            aria-label="Toggle theme"
          >
            {dark ? '🌙' : '☀️'}
          </button>
        </header>
        <main className="flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  )
}