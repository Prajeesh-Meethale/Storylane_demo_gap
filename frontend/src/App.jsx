import { useState, useEffect } from 'react'
import { API_BASE } from './config'
import UploadPage from './components/UploadPage'
import ScanProgress from './components/ScanProgress'
import Dashboard from './components/Dashboard'

export default function App() {
  const [page, setPage] = useState('upload')
  const [jobId, setJobId] = useState(null)
  const [totalCompanies, setTotalCompanies] = useState(0)
  const [results, setResults] = useState([])

  const [openRouterKey, setOpenRouterKeyState] = useState(
    () => localStorage.getItem('or_key') || ''
  )
  const [openRouterModel, setOpenRouterModelState] = useState(
    () => localStorage.getItem('or_model') || 'openai/gpt-4o-mini'
  )

  const setOpenRouterKey = (v) => {
    setOpenRouterKeyState(v)
    localStorage.setItem('or_key', v)
  }
  const setOpenRouterModel = (v) => {
    setOpenRouterModelState(v)
    localStorage.setItem('or_model', v)
  }

  useEffect(() => {
    fetch(`${API_BASE}/api/config`).catch(() => {})
  }, [])

  const aiEnabled = Boolean(openRouterKey)

  const handleScanStart = (id, total) => {
    setJobId(id)
    setTotalCompanies(total)
    setPage('scanning')
  }

  const handleScanComplete = (finalResults) => {
    setResults(finalResults)
    setPage('results')
  }

  const handleNewScan = () => {
    setJobId(null)
    setResults([])
    setTotalCompanies(0)
    setPage('upload')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {page === 'upload' && (
        <UploadPage
          onScanStart={handleScanStart}
          aiEnabled={aiEnabled}
          openRouterKey={openRouterKey}
          openRouterModel={openRouterModel}
          setOpenRouterKey={setOpenRouterKey}
          setOpenRouterModel={setOpenRouterModel}
        />
      )}
      {page === 'scanning' && (
        <ScanProgress
          jobId={jobId}
          total={totalCompanies}
          onComplete={handleScanComplete}
          onHome={handleNewScan}
        />
      )}
      {page === 'results' && (
        <Dashboard
          results={results}
          jobId={jobId}
          aiEnabled={aiEnabled}
          openRouterKey={openRouterKey}
          openRouterModel={openRouterModel}
          onNewScan={handleNewScan}
          onHome={handleNewScan}
        />
      )}
    </div>
  )
}
