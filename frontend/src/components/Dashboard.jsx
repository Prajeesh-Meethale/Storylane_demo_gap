import { useState, useMemo } from 'react'
import { API_BASE } from '../config'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Target, Download, Plus, ExternalLink, Mail, ChevronUp, ChevronDown, Star, AlertCircle } from 'lucide-react'
import OutreachModal from './OutreachModal'

const TOOL_COLORS = {
  Storylane: '#6366f1',
  Navattic: '#8b5cf6',
  Arcade: '#ec4899',
  Demoboost: '#f59e0b',
  Reprise: '#10b981',
  Walnut: '#14b8a6',
  Supademo: '#f97316',
  Consensus: '#3b82f6',
  Demostack: '#ef4444',
  Unknown: '#94a3b8',
}

const PIE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#14b8a6', '#f97316', '#3b82f6', '#94a3b8']

function StatCard({ label, value, sub, color }) {
  const colorMap = {
    orange: 'from-orange-500/20 to-orange-600/5 border-orange-500/20 text-orange-400',
    emerald: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/20 text-emerald-400',
    red: 'from-red-500/20 to-red-600/5 border-red-500/20 text-red-400',
    indigo: 'from-indigo-500/20 to-indigo-600/5 border-indigo-500/20 text-indigo-400',
  }
  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-xl p-5`}>
      <div className={`text-4xl font-bold mb-1 ${colorMap[color].split(' ').pop()}`}>{value}</div>
      <div className="text-white font-semibold text-sm">{label}</div>
      <div className="text-slate-400 text-xs mt-0.5">{sub}</div>
    </div>
  )
}

function PriorityDot({ priority }) {
  const p = parseInt(priority)
  if (!p) return <span className="text-slate-600">—</span>
  const colors = ['', 'bg-slate-500', 'bg-blue-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500']
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className={`w-2 h-2 rounded-full ${i <= p ? colors[p] : 'bg-slate-700'}`} />
      ))}
    </div>
  )
}

function SortButton({ field, current, dir, onSort }) {
  const active = current === field
  return (
    <button onClick={() => onSort(field)} className="flex items-center gap-0.5 hover:text-white transition-colors">
      <span>{field}</span>
      <div className="flex flex-col">
        <ChevronUp className={`w-2.5 h-2.5 -mb-0.5 ${active && dir === 'asc' ? 'text-indigo-400' : 'text-slate-600'}`} />
        <ChevronDown className={`w-2.5 h-2.5 ${active && dir === 'desc' ? 'text-indigo-400' : 'text-slate-600'}`} />
      </div>
    </button>
  )
}

export default function Dashboard({ results, jobId, aiEnabled, openRouterKey, openRouterModel, onNewScan, onHome }) {
  const [filter, setFilter] = useState('prospects')
  const [sortField, setSortField] = useState('priority')
  const [sortDir, setSortDir] = useState('desc')
  const [outreachCompany, setOutreachCompany] = useState(null)

  const prospects = results.filter(r => r.has_demo === 'no')
  const hasDemo = results.filter(r => r.has_demo === 'yes')
  const errors = results.filter(r => r.has_demo === 'error')

  // Tool distribution
  const toolData = useMemo(() => {
    const counts = {}
    hasDemo.forEach(r => {
      const tool = r.demo_tool || 'Unknown'
      counts[tool] = (counts[tool] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [hasDemo])

  // Priority distribution
  const priorityData = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    prospects.forEach(r => {
      const p = parseInt(r.priority)
      if (p >= 1 && p <= 5) counts[p]++
    })
    return Object.entries(counts).map(([p, count]) => ({
      name: `P${p}`,
      count,
      fill: ['#475569', '#3b82f6', '#f59e0b', '#f97316', '#ef4444'][parseInt(p) - 1]
    }))
  }, [prospects])

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('desc') }
  }

  const filtered = useMemo(() => {
    const base = filter === 'prospects' ? prospects : filter === 'hasDemo' ? hasDemo : filter === 'errors' ? errors : results
    return [...base].sort((a, b) => {
      let av = a[sortField] ?? ''
      let bv = b[sortField] ?? ''
      if (sortField === 'priority') {
        av = parseInt(av) || 0
        bv = parseInt(bv) || 0
      } else {
        av = String(av).toLowerCase()
        bv = String(bv).toLowerCase()
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [filter, results, sortField, sortDir])

  const handleExport = () => {
    window.location.href = `${API_BASE}/api/export/${jobId}`
  }

  const tabs = [
    { id: 'prospects', label: `Prospects`, count: prospects.length, color: 'orange' },
    { id: 'hasDemo', label: 'Has Demo', count: hasDemo.length, color: 'emerald' },
    { id: 'errors', label: 'Errors', count: errors.length, color: 'red' },
    { id: 'all', label: 'All', count: results.length, color: 'slate' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950">
      {/* Header */}
      <header className="border-b border-white/10 px-8 py-5 sticky top-0 bg-slate-900/80 backdrop-blur z-10">
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          <button onClick={onHome} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-semibold text-lg">Demo Gap Finder</span>
          </button>
          <span className="text-slate-500 text-sm">— {results.length} companies scanned</span>
          <div className="ml-auto flex items-center gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={onNewScan}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Scan
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-8 py-8 space-y-8">
        {/* Stat Cards */}
        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Total Scanned" value={results.length} sub="companies analyzed" color="indigo" />
          <StatCard label="Prospects Found" value={prospects.length} sub="no demo detected" color="orange" />
          <StatCard label="Already Have Demo" value={hasDemo.length} sub="competitor intel" color="emerald" />
          <StatCard label="Scan Errors" value={errors.length} sub="could not reach" color="red" />
        </div>

        {/* Charts Row */}
        {(toolData.length > 0 || priorityData.some(d => d.count > 0)) && (
          <div className="grid grid-cols-2 gap-6">
            {/* Tool Pie Chart */}
            {toolData.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-1">Demo Tool Distribution</h3>
                <p className="text-slate-400 text-xs mb-5">Among companies that have interactive demos</p>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={toolData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                      {toolData.map((entry, index) => (
                        <Cell key={entry.name} fill={TOOL_COLORS[entry.name] || PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9' }}
                      labelStyle={{ color: '#94a3b8' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Priority Bar Chart */}
            {prospects.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-1">Prospect Priority Scores</h3>
                <p className="text-slate-400 text-xs mb-5">P5 = best fit for Storylane outreach</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={priorityData} barSize={36}>
                    <XAxis dataKey="name" stroke="#475569" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis stroke="#475569" tick={{ fill: '#94a3b8', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9' }}
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    />
                    <Bar dataKey="count" name="Companies" radius={[4, 4, 0, 0]}>
                      {priorityData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* Results Table */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          {/* Table Header / Tabs */}
          <div className="flex items-center gap-1 px-4 pt-4 pb-0 border-b border-white/10">
            {tabs.map(({ id, label, count, color }) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors -mb-px ${
                  filter === id
                    ? 'text-white border-indigo-500 bg-indigo-500/10'
                    : 'text-slate-400 border-transparent hover:text-slate-300'
                }`}
              >
                {label}
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  filter === id ? 'bg-indigo-500 text-white' : 'bg-white/10 text-slate-400'
                }`}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">
                    <SortButton field="name" current={sortField} dir={sortDir} onSort={handleSort} />
                  </th>
                  <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">Status</th>
                  {filter !== 'hasDemo' && (
                    <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">
                      <SortButton field="priority" current={sortField} dir={sortDir} onSort={handleSort} />
                    </th>
                  )}
                  {filter !== 'prospects' && filter !== 'errors' && (
                    <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">Demo Tool</th>
                  )}
                  <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">
                    <SortButton field="category" current={sortField} dir={sortDir} onSort={handleSort} />
                  </th>
                  <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">Stage</th>
                  <th className="text-left px-4 py-3 text-slate-400 text-xs uppercase tracking-wide font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No results in this category.
                    </td>
                  </tr>
                )}
                {filtered.map((row, i) => (
                  <tr key={`${row.name}-${i}`} className="hover:bg-white/3 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          row.has_demo === 'yes' ? 'bg-emerald-400' :
                          row.has_demo === 'no' ? 'bg-orange-400' : 'bg-red-400'
                        }`} />
                        <div>
                          <div className="text-white text-sm font-medium">{row.name}</div>
                          <a
                            href={row.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-500 text-xs hover:text-indigo-400 flex items-center gap-0.5 group/link"
                          >
                            {row.url?.replace('https://', '').replace('http://', '').slice(0, 35)}
                            <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover/link:opacity-100" />
                          </a>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {row.has_demo === 'yes' && (
                        <span className="text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 rounded-full px-2.5 py-1">
                          Has Demo
                        </span>
                      )}
                      {row.has_demo === 'no' && (
                        <span className="text-xs bg-orange-500/15 text-orange-400 border border-orange-500/25 rounded-full px-2.5 py-1">
                          🎯 Prospect
                        </span>
                      )}
                      {row.has_demo === 'error' && (
                        <span className="text-xs bg-red-500/15 text-red-400 border border-red-500/25 rounded-full px-2.5 py-1 flex items-center gap-1 w-fit">
                          <AlertCircle className="w-3 h-3" /> Error
                        </span>
                      )}
                    </td>

                    {filter !== 'hasDemo' && (
                      <td className="px-4 py-3">
                        <PriorityDot priority={row.priority} />
                      </td>
                    )}

                    {filter !== 'prospects' && filter !== 'errors' && (
                      <td className="px-4 py-3">
                        {row.demo_tool ? (
                          <span className="text-xs text-slate-300 bg-white/5 border border-white/10 rounded px-2 py-1">
                            {row.demo_tool}
                          </span>
                        ) : (
                          <span className="text-slate-600 text-xs">—</span>
                        )}
                      </td>
                    )}

                    <td className="px-4 py-3 text-slate-400 text-xs">{row.category || '—'}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{row.stage || '—'}</td>

                    <td className="px-4 py-3">
                      {row.has_demo === 'no' && (
                        <button
                          onClick={() => setOutreachCompany(row)}
                          className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Mail className="w-3 h-3" />
                          Outreach
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer note */}
        <p className="text-center text-slate-600 text-xs pb-4">
          Demo Gap Finder · Scans 12 demo tools · Outreach by {aiEnabled ? `${openRouterModel}` : 'smart templates'}
        </p>
      </div>

      {/* Outreach Modal */}
      {outreachCompany && (
        <OutreachModal
          company={outreachCompany}
          aiEnabled={aiEnabled}
          openRouterKey={openRouterKey}
          openRouterModel={openRouterModel}
          onClose={() => setOutreachCompany(null)}
        />
      )}
    </div>
  )
}
