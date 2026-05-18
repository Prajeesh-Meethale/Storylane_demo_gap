import { useState, useRef } from 'react'
import { API_BASE } from '../config'
import { Upload, FileText, Zap, Target, TrendingUp, Download, AlertCircle, ChevronDown, Eye, EyeOff, Settings, Mail, Linkedin } from 'lucide-react'

const SAMPLE_CSV = `name,url,category,stage,employees
Notion,https://notion.so,Productivity,Series C,500
Linear,https://linear.app,Project Management,Series B,150
Figma,https://figma.com,Design,Acquired,800
Retool,https://retool.com,Low-code,Series C,500
Webflow,https://webflow.com,CMS,Series B,600
Airtable,https://airtable.com,Database,Series F,800
ClickUp,https://clickup.com,Project Management,Series C,800
Gusto,https://gusto.com,HR,Series E,2300
Lattice,https://lattice.com,HR,Series F,500
Chargebee,https://chargebee.com,Billing,Series G,1000
PostHog,https://posthog.com,Analytics,Series B,100
Amplitude,https://amplitude.com,Analytics,Public,800
Mixpanel,https://mixpanel.com,Analytics,Series C,500
Brex,https://brex.com,Fintech,Series D,1200
Rippling,https://rippling.com,HR,Series E,1000
`

const MODELS = [
  { value: 'openai/gpt-4o-mini',              label: 'GPT-4o mini  (fast, cheap)' },
  { value: 'openai/gpt-4o',                   label: 'GPT-4o  (best quality)' },
  { value: 'anthropic/claude-3.5-sonnet',     label: 'Claude 3.5 Sonnet' },
  { value: 'anthropic/claude-3-haiku',        label: 'Claude 3 Haiku  (fast)' },
  { value: 'google/gemini-flash-1.5',         label: 'Gemini Flash 1.5' },
  { value: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B  (free)' },
]

export default function UploadPage({
  onScanStart, aiEnabled,
  openRouterKey, openRouterModel,
  setOpenRouterKey, setOpenRouterModel,
}) {
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showAI, setShowAI] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    if (!f.name.endsWith('.csv')) {
      setError('Please upload a .csv file')
      return
    }
    setError('')
    setFile(f)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleScan = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch(`${API_BASE}/api/scan`, { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Scan failed')
      onScanStart(data.job_id, data.total)
    } catch (e) {
      setError(e.message)
      setLoading(false)
    }
  }

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'sample_companies.csv'
    a.click()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950">
      {/* Header */}
      <header className="border-b border-white/10 px-8 py-5">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-semibold text-lg tracking-tight">Demo Gap Finder</span>
          </div>
          <span className="ml-2 text-xs bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full px-2 py-0.5">
            by Storylane
          </span>
          {aiEnabled ? (
            <span className="ml-1 text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full px-2 py-0.5 flex items-center gap-1">
              <Zap className="w-3 h-3" /> AI · {openRouterModel.split('/')[1] || openRouterModel}
            </span>
          ) : (
            <span className="ml-1 text-xs bg-slate-700/60 text-slate-400 border border-slate-600/50 rounded-full px-2 py-0.5 flex items-center gap-1">
              <FileText className="w-3 h-3" /> Smart templates
            </span>
          )}
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-5xl mx-auto px-8 pt-20 pb-12 text-center">
        <div className="inline-flex items-center gap-2 text-indigo-300 text-sm font-medium bg-indigo-500/10 border border-indigo-500/20 rounded-full px-4 py-1.5 mb-6">
          <TrendingUp className="w-3.5 h-3.5" />
          Prospect Intelligence Tool
        </div>
        <h1 className="text-5xl font-bold text-white mb-4 tracking-tight leading-tight">
          Find SaaS companies<br />
          <span className="text-indigo-400">without interactive demos</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-3">
          Upload a list of companies → get instant signal on who has a demo, who doesn't, and AI-written outreach for every prospect.
        </p>
        <p className="text-slate-500 text-sm">
          Scans for Storylane, Navattic, Arcade, Reprise, Walnut, and 6 other demo tools.
        </p>
      </div>

      {/* Upload Card */}
      <div className="max-w-2xl mx-auto px-8 pb-20">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur">
          {/* Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
              dragging
                ? 'border-indigo-400 bg-indigo-500/10'
                : file
                ? 'border-emerald-400/50 bg-emerald-500/5'
                : 'border-slate-600 hover:border-indigo-500 hover:bg-white/5'
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => handleFile(e.target.files[0])}
            />
            {file ? (
              <>
                <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-6 h-6 text-emerald-400" />
                </div>
                <p className="text-white font-medium">{file.name}</p>
                <p className="text-slate-400 text-sm mt-1">{(file.size / 1024).toFixed(1)} KB · Click to change</p>
              </>
            ) : (
              <>
                <div className="w-12 h-12 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-6 h-6 text-indigo-400" />
                </div>
                <p className="text-white font-medium">Drop your CSV here</p>
                <p className="text-slate-400 text-sm mt-1">or click to browse</p>
              </>
            )}
          </div>

          {/* Format hint */}
          <div className="mt-4 bg-slate-800/50 rounded-lg px-4 py-3 text-sm text-slate-400 flex items-start gap-2">
            <FileText className="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-500" />
            <span>
              Required columns: <code className="text-indigo-300 bg-indigo-500/10 px-1 rounded">name</code>,{' '}
              <code className="text-indigo-300 bg-indigo-500/10 px-1 rounded">url</code>
              &nbsp;· Optional:{' '}
              <code className="text-slate-300">category</code>, <code className="text-slate-300">stage</code>,{' '}
              <code className="text-slate-300">employees</code> (used for priority scoring)
            </span>
          </div>

          {/* AI Settings Panel */}
          <div className="mt-4 border border-white/10 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowAI(s => !s)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-300 font-medium">AI Outreach Settings</span>
              </div>
              <div className="flex items-center gap-2">
                {aiEnabled ? (
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                    Active
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Not configured</span>
                )}
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${showAI ? 'rotate-180' : ''}`} />
              </div>
            </button>

            {showAI && (
              <div className="px-4 pb-4 pt-1 space-y-3 bg-slate-800/30">
                <div>
                  <label className="text-slate-400 text-xs font-medium block mb-1.5">
                    OpenRouter API Key
                    <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="ml-2 text-indigo-400 hover:underline">get key ↗</a>
                  </label>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      placeholder="sk-or-v1-..."
                      value={openRouterKey}
                      onChange={e => setOpenRouterKey(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 pr-10 text-white text-sm placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      onClick={() => setShowKey(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-slate-600 text-xs mt-1">Saved in browser only. Never sent anywhere except OpenRouter.</p>
                </div>

                <div>
                  <label className="text-slate-400 text-xs font-medium block mb-1.5">Model</label>
                  <select
                    value={openRouterModel}
                    onChange={e => setOpenRouterModel(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {MODELS.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>

                {aiEnabled && (
                  <div className="flex items-center gap-2 text-emerald-400 text-xs bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                    <Zap className="w-3.5 h-3.5" />
                    AI outreach active — using {openRouterModel}
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="mt-3 flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 flex gap-3">
            <button
              onClick={downloadSample}
              className="flex items-center gap-2 px-4 py-2.5 text-slate-300 text-sm border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
            >
              <Download className="w-4 h-4" />
              Sample CSV
            </button>
            <button
              onClick={handleScan}
              disabled={!file || loading}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-all ${
                file && !loading
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Starting scan...
                </>
              ) : (
                <>
                  <Target className="w-4 h-4" />
                  Start Scan
                </>
              )}
            </button>
          </div>
        </div>

        {/* How it works */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          {[
            { icon: Upload, label: 'Upload CSV', desc: 'Company list with name + URL' },
            { icon: Zap, label: 'Live Scan', desc: 'Detects 12 demo tools in real-time' },
            { icon: TrendingUp, label: 'Get Intel', desc: 'Prospects ranked + AI outreach ready' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="text-center">
              <div className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Icon className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-white text-sm font-medium">{label}</p>
              <p className="text-slate-500 text-xs mt-0.5">{desc}</p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-10 text-center space-y-3">
          <p className="text-slate-500 text-sm">
            Made for{' '}
            <span className="text-indigo-400 font-medium">Storylane</span>
            {' '}by{' '}
            <span className="text-white font-medium">Prajeesh PM</span>
          </p>
          <div className="flex items-center justify-center gap-4">
            <a
              href="https://www.linkedin.com/in/prajeesh-pm/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-400 text-xs transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5" />
              linkedin.com/in/prajeesh-pm
            </a>
            <span className="text-slate-700">·</span>
            <a
              href="mailto:Prajeeshmeethale@gmail.com"
              className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-400 text-xs transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              Prajeeshmeethale@gmail.com
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
