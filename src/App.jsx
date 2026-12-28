import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ThemeToggle from './components/ThemeToggle'
import NavBar from './components/NavBar'
import { useSwipeNav } from './hooks/useSwipeNav'
import LoadingSpinner from './components/LoadingSpinner'
import SourceAttribution from './components/SourceAttribution'
import { useCurrentUser } from './hooks/useCurrentUser'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const MatchesPage = lazy(() => import('./pages/MatchesPage'))
const RankingPage = lazy(() => import('./pages/RankingPage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const PendingApprovalPage = lazy(() => import('./pages/PendingApprovalPage'))

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  const profile = useCurrentUser(user?.uid)
  if (loading) return <LoadingSpinner label="Chargement…" />
  if (!user) return <Navigate to="/login" replace />
  // Only legacy profiles explicitly marked approved:false remain behind this page.
  if (profile?.approved === false) return <PendingApprovalPage />
  return children
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingSpinner label="Chargement…" />
  return user ? <Navigate to="/dashboard" replace /> : (
    <>
      <ThemeToggle className="absolute top-[calc(.5rem+env(safe-area-inset-top))] right-3 z-10 bg-creme-light text-warm-black" />
      {children}
    </>
  )
}

function AppLayout({ children }) {
  useSwipeNav()
  return (
    <div className="max-w-lg mx-auto min-h-screen relative">
      {children}
      <SourceAttribution />
      <NavBar />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<LoadingSpinner label="Chargement…" />}>
      <Routes>
        {/* Public */}
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Private */}
        <Route path="/dashboard" element={
          <PrivateRoute><AppLayout><DashboardPage /></AppLayout></PrivateRoute>
        } />
        <Route path="/matchs" element={
          <PrivateRoute><AppLayout><MatchesPage /></AppLayout></PrivateRoute>
        } />
        <Route path="/classement" element={
          <PrivateRoute><AppLayout><RankingPage /></AppLayout></PrivateRoute>
        } />
        <Route path="/chat/:salonId" element={
          <PrivateRoute><ChatPage /></PrivateRoute>
        } />
        <Route path="/profil" element={
          <PrivateRoute><AppLayout><ProfilePage /></AppLayout></PrivateRoute>
        } />
        <Route path="/admin" element={
          <PrivateRoute><AdminPage /></PrivateRoute>
        } />

        {/* Default */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  )
}
