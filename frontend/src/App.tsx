import { useState } from 'react'
import type { Page } from './components/Header.tsx'
import BillsPage from './pages/BillsPage.tsx'
import FlatsPage from './pages/FlatsPage.tsx'

function App() {
  const [page, setPage] = useState<Page>('flats')

  return page === 'flats' ? (
    <FlatsPage onNavigate={setPage} />
  ) : (
    <BillsPage onNavigate={setPage} />
  )
}

export default App
