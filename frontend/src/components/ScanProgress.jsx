import { useEffect, useState, useRef } from 'react'
import { API_BASE } from '../config'
import { Target, CheckCircle, XCircle, AlertCircle, Loader2, Wifi } from 'lucide-react'

function StatusIcon({ status }) {
  if (status === 'scanning') return <Loader2 className="w-4 h-4 text-indigo-400 animate-spin flex-shrink-0" />
  if (status === 'yes') return <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
  if (status === 'no') return <Target className="w-4 h-4 text-orange-400 flex-shrink-0" />
  if (status === 'error') return <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
  return <XCircle className="w-4 h-4 text-slate-500 flex-shrink-0" />
}

function StatusBadge({ status, tool }) {
  if (status === 'scanning') return <span className="text-xs text-indigo-400 animate-scan-pulse">Scanning...</span>
  if (status === 'yes') return (
    <span className="text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 rounded px-2 py-0.5">
      Has Demo {tool ? `· ${tool}` : ''}
    </span>
  )
  if (status === 'no') return (
    <span className="text-xs bg-orange-500/15 text-orange-400 border border-orange-500/25 rounded px-2 py-0.5">
      🎯 Prospect
    </span>
  )
  if (status === 'error') return <span className="text-xs text-red-400">Error</span>
  return null
}

export default function ScanProgress({ jobId, total, onComplete, onHome }) {
  const [feed, setFeed] = useState([])
  const [scanned, setScanned] = useState(0)
  const [counts, setCounts] = useState({ prospects: 0, hasDemo: 0, errors: 0 })
  const [done, setDone] = useState(false)
  const [connected, setConnected] = useState(false)
  const feedRef = useRef(null)
  const resultsRef = useRef([])

  useEffect(() => {
    const es = new EventSource(`${API_BASE}/api/scan/${jobId}/stream`)

    es.onopen = () => setConnected(true)

    es.onmessage = (e) => {
      const event = JSON.parse(e.data)

      if (event.type === 'scanning') {
        setScanned(event.index)
        setFeed(prev => [{
          id: `scan-${event.index}-${event.name}`,
          name: event.name,
          url: event.url,
          status: 'scanning',
        }, ...prev].slice(0, 80))
      }

      if (event.type === 'result') {
        const r = event.result
        resultsRef.current.push(r)
        setScanned(event.index + 1)
        setFeed(prev => {
          const idx = prev.findIndex(item => item.name === r.name)
          if (idx !== -1) {
            const updated = [...prev]
            updated[idx] = { ...updated[idx], status: r.has_demo, tool: r.demo_tool }
            return updated
          }
          // result arrived without a prior scanning event — add it directly
          return [{
            id: `res-${event.index}`,
            name: r.name,
            url: r.url,
            status: r.has_demo,
            tool: r.demo_tool,
          }, ...prev].slice(0, 80)
        })
        setCounts(prev => ({
          prospects: prev.prospects + (r.has_demo === 'no' ? 1 : 0),
          hasDemo: prev.hasDemo + (r.has_demo === 'yes' ? 1 : 0),
          errors: prev.errors + (r.has_demo === 'error' ? 1 : 0),
        }))
      }

      if (event.type === 'done') {
        setDone(true)
        setConnected(false)
        es.close()
        fetch(`${API_BASE}/api/scan/${jobId}/results`)
          .then(r => r.json())
          .then(data => onComplete(data.results))
      }
    }

    es.onerror = (err) => {
      setConnected(false)
    }

    return () => es.close()
  }, [jobId])

  const progress = total > 0 ? Math.round((scanned / total) * 100) : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex flex-col">
      {/* Header */}
      <header className="border-b border-white/10 px-8 py-5">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <button onClick={onHome} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-semibold text-lg">Demo Gap Finder</span>
          </button>
          <div className={`ml-auto flex items-center gap-1.5 text-xs ${connected ? 'text-emerald-400' : 'text-slate-500'}`}>
            <Wifi className="w-3.5 h-3.5" />
            {connected ? 'Live' : done ? 'Complete' : 'Connecting...'}
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto w-full px-8 pt-12 pb-16 flex-1">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-2xl font-bold text-white">
              {done ? 'Scan Complete' : 'Scanning companies...'}
            </h2>
            <span className="text-slate-400 text-sm">{scanned} / {total}</span>
          </div>
          <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-slate-500 text-xs">{progress}% complete</span>
            {!done && <span className="text-slate-500 text-xs animate-scan-pulse">Running...</span>}
          </div>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Prospects', value: counts.prospects, color: 'orange', desc: 'No demo found' },
            { label: 'Has Demo', value: counts.hasDemo, color: 'emerald', desc: 'Already using one' },
            { label: 'Errors', value: counts.errors, color: 'red', desc: 'Could not scan' },
          ].map(({ label, value, color, desc }) => (
            <div key={label} className={`bg-white/5 border border-white/10 rounded-xl p-4`}>
              <div className={`text-3xl font-bold text-${color}-400 mb-1`}>{value}</div>
              <div className="text-white text-sm font-medium">{label}</div>
              <div className="text-slate-500 text-xs">{desc}</div>
            </div>
          ))}
        </div>

        {/* Live Feed */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-slate-300 text-sm font-medium">Live Activity</span>
            <span className="text-slate-500 text-xs">{feed.length} entries</span>
          </div>
          <div ref={feedRef} className="overflow-y-auto max-h-80 scrollbar-thin divide-y divide-white/5">
            {feed.length === 0 && (
              <div className="py-8 text-center text-slate-500 text-sm">Waiting for first result...</div>
            )}
            {feed.map((item) => (
              <div key={item.id} className="px-4 py-3 flex items-center gap-3">
                <StatusIcon status={item.status} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-white text-sm font-medium truncate">{item.name}</span>
                    <StatusBadge status={item.status} tool={item.tool} />
                  </div>
                  <span className="text-slate-500 text-xs truncate block">{item.url}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {done && (
          <div className="mt-6 flex items-center justify-center gap-3 text-slate-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            Loading results dashboard...
          </div>
        )}
      </div>
    </div>
  )
}
