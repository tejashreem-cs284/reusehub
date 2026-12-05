import { lazy, Suspense, useEffect } from 'react'
import { Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Spinner from './components/Spinner'
import Home from './pages/Home'

// Everything except the home page is loaded on demand -> smaller first download
const ItemDetail = lazy(() => import('./pages/ItemDetail'))
const ItemForm = lazy(() => import('./pages/ItemForm'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const MyListings = lazy(() => import('./pages/MyListings'))
const Requests = lazy(() => import('./pages/Requests'))
const Favorites = lazy(() => import('./pages/Favorites'))
const Profile = lazy(() => import('./pages/Profile'))
const NotFound = lazy(() => import('./pages/NotFound'))

function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <Navbar />
      <main>
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  const guard = (element) => <ProtectedRoute>{element}</ProtectedRoute>

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="items/:id" element={<ItemDetail />} />
        <Route path="items/:id/edit" element={guard(<ItemForm />)} />
        <Route path="sell" element={guard(<ItemForm />)} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="my-listings" element={guard(<MyListings />)} />
        <Route path="requests" element={guard(<Requests />)} />
        <Route path="favorites" element={guard(<Favorites />)} />
        <Route path="profile" element={guard(<Profile />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
