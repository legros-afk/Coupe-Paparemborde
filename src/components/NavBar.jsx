import ThemeToggle from './ThemeToggle'
import Icon from './Icon'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useUnreadGeneral } from '../hooks/useUnreadGeneral'

const links = [
  { to: '/dashboard',    icon: 'home', label: 'Accueil' },
  { to: '/matchs',       icon: 'ball', label: 'Matchs'  },
  { to: '/chat/general', icon: 'chat', label: 'Chat'    },
  { to: '/profil',       icon: 'profile', label: 'Profil'  },
]

export default function NavBar() {
  const { user }  = useAuth()
  const profile   = useCurrentUser(user?.uid)
  const hasUnread = useUnreadGeneral(user?.uid)
  const isAdmin   = profile?.isAdmin === true

  const allLinks = isAdmin
    ? [...links, { to: '/admin', icon: 'admin', label: 'Admin' }]
    : links

  return (
    <nav aria-label="Navigation principale" className="fixed bottom-0 left-0 right-0 bg-creme-light border-t border-creme-mid shadow-lg z-50"
         style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="max-w-lg mx-auto flex h-16 p-1">
        {allLinks.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex-1 flex min-h-11 flex-col items-center justify-center py-2 gap-0.5 text-xs rounded-xl transition-colors duration-200 ${
                isActive ? 'bg-warm-black text-lime-rwc' : 'text-warm-black hover:bg-creme-mid'
              }`
            }
          >
            <span className="relative text-xl leading-none">
              <Icon name={icon} />
              {label === 'Chat' && hasUnread && (
                <span className="absolute -top-0.5 -right-1.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white"
                      ><span className="sr-only">Nouveaux messages</span></span>
              )}
            </span>
            <span className="font-medium">{label}</span>
          </NavLink>
        ))}
        <ThemeToggle />
      </div>
    </nav>
  )
}
