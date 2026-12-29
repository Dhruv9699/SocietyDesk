import { useState } from 'react'
import type { Page } from './components/Header.tsx'
import BillsPage from './pages/BillsPage.tsx'
import ComplaintsPage from './pages/ComplaintsPage.tsx'
import FlatsPage from './pages/FlatsPage.tsx'

function App() {
  const [page, setPage] = useState<Page>('flats')

  if (page === 'bills') return <BillsPage onNavigate={setPage} />
  if (page === 'complaints') return <ComplaintsPage onNavigate={setPage} />
  return <FlatsPage onNavigate={setPage} />
}

export default App
