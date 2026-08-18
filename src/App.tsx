import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import HomePage from './pages/HomePage'
import RecallExplorerPage from './pages/RecallExplorerPage'
import ModelDetailPage from './pages/ModelDetailPage'
import PlaceholderPage from './pages/PlaceholderPage'
import PartDetailPage from './pages/PartDetailPage'
import SupplierDetailPage from './pages/SupplierDetailPage'
import SearchPage from './pages/SearchPage'
import Skeleton from './components/Skeleton'

// The force-graph bundle is large — load it only when the Explorer is opened.
const GraphExplorerPage = lazy(() => import('./pages/GraphExplorerPage'))

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/recalls" element={<RecallExplorerPage />} />
          <Route path="/models/:id" element={<ModelDetailPage />} />
          <Route path="/parts/:id" element={<PartDetailPage />} />
          <Route path="/suppliers/:id" element={<SupplierDetailPage />} />
          <Route
            path="/explore"
            element={
              <Suspense
                fallback={
                  <div className="mx-auto max-w-6xl px-6 py-8">
                    <Skeleton className="h-9 w-64" />
                    <div className="mt-4">
                      <Skeleton className="h-[560px] w-full" />
                    </div>
                  </div>
                }
              >
                <GraphExplorerPage />
              </Suspense>
            }
          />
          <Route path="/search" element={<SearchPage />} />
          <Route
            path="*"
            element={<PlaceholderPage title="Page not found" description="That route doesn't exist." />}
          />
        </Route>
</Routes>
      </BrowserRouter>
    </ErrorBoundary>
  )
}