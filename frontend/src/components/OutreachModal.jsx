import { useState, useEffect, useRef } from 'react'
import { API_BASE } from '../config'
import { X, Copy, Check, RefreshCw, Mail, Linkedin, Zap, FileText, Sparkles } from 'lucide-react'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white border border-white/10 hover:border-white/20 rounded-lg px-3 py-1.5 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copied!' : 'Copy'}
    </button>
  )
}

export default function OutreachModal({ company, aiEnabled, openRouterKey, openRouterModel, onClose }) {
  const [tab, setTab] = useState('email')
  const [loadingTemplate, setLoadingTemplate] = useState(true)
  const [loadingAI, setLoadingAI] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const aiTooltipRef = useRef(null)
  const [showTooltip, setShowTooltip] = useState(false)

  const callAPI = async (withKey) => {
    const headers = { 'Content-Type': 'application/json' }
    if (withKey && openRouterKey) {
      headers['X-OpenRouter-Key'] = openRouterKey
      headers['X-OpenRouter-Model'] = openRouterModel || 'openai/gpt-4o-mini'
    }
    const res = await fetch(`${API_BASE}/api/outreach`, {
      method: 'POST',
      headers,
      body: JSON.stringify(company),
    })
    const d = await res.json()
    if (!res.ok) throw new Error(d.detail || 'Failed')
    return d
  }

  const loadTemplate = async () => {
    setLoadingTemplate(true)
    setError('')
    try {
      const d = await callAPI(false)
      setData(d)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingTemplate(false)
    }
  }

  const generateAI = async () => {
    if (!openRouterKey) return
    setLoadingAI(true)
    setError('')
    try {
      const d = await callAPI(true)
      setData(d)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingAI(false)
    }
  }

  useEffect(() => { loadTemplate() }, [])

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-xl shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-white/10">
          <div>
            <h3 className="text-white font-semibold text-lg">{company.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <a href={company.url} target="_blank" rel="noopener noreferrer" className="text-indigo-400 text-xs hover:underline">
                {company.url}
              </a>
              {company.category && (
                <span className="text-xs text-slate-500 bg-white/5 border border-white/10 rounded px-2 py-0.5">
                  {company.category}
                </span>
              )}
              {company.stage && (
                <span className="text-xs text-slate-500 bg-white/5 border border-white/10 rounded px-2 py-0.5">
                  {company.stage}
                </span>
              )}
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* AI/Template Badge + error */}
        {data && (
          <div className="px-6 pt-4 space-y-2">
            <div className={`inline-flex items-center gap-1.5 text-xs rounded-full px-3 py-1 border ${
              data.generated_by === 'ai'
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25'
                : 'bg-slate-700/50 text-slate-400 border-slate-600'
            }`}>
              {data.generated_by === 'ai' ? <Zap className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
              {data.generated_by === 'ai' ? `AI · ${data.model || 'OpenRouter'}` : 'Smart template'}
            </div>
            {data.error && (
              <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                <span className="font-medium">AI error (used template instead):</span> {data.error}
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 px-6 pt-4">
          {[
            { id: 'email', label: 'Cold Email', icon: Mail },
            { id: 'linkedin', label: 'LinkedIn DM', icon: Linkedin },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-4 min-h-48">
          {loadingTemplate && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
              <p className="text-slate-400 text-sm">Loading template...</p>
            </div>
          )}

          {loadingAI && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
              <p className="text-slate-400 text-sm">Generating AI outreach...</p>
            </div>
          )}

          {error && (
            <div className="py-8 text-center text-red-400 text-sm">
              {error}
            </div>
          )}

          {data && !loadingTemplate && !loadingAI && (
            <>
              {tab === 'email' && (
                <div className="space-y-3">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-slate-400 text-xs uppercase tracking-wide font-medium">Subject</span>
                      <CopyButton text={data.email_subject} />
                    </div>
                    <p className="text-white font-medium">{data.email_subject}</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-slate-400 text-xs uppercase tracking-wide font-medium">Body</span>
                      <CopyButton text={data.email_body} />
                    </div>
                    <pre className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                      {data.email_body}
                    </pre>
                  </div>
                </div>
              )}

              {tab === 'linkedin' && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-slate-400 text-xs uppercase tracking-wide font-medium">Message</span>
                    <CopyButton text={data.linkedin_message} />
                  </div>
                  <pre className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                    {data.linkedin_message}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 flex justify-between items-center gap-3">
          {/* Regenerate current mode */}
          <button
            onClick={data?.generated_by === 'ai' ? generateAI : loadTemplate}
            disabled={loadingTemplate || loadingAI}
            className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors disabled:opacity-40"
          >
            <RefreshCw className={`w-4 h-4 ${(loadingTemplate || loadingAI) ? 'animate-spin' : ''}`} />
            Regenerate
          </button>

          <div className="flex items-center gap-2 ml-auto">
            {/* Generate with AI button */}
            {data?.generated_by !== 'ai' && (
              <div className="relative" ref={aiTooltipRef}
                onMouseEnter={() => !openRouterKey && setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
              >
                <button
                  onClick={generateAI}
                  disabled={!openRouterKey || loadingAI}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
                    openRouterKey
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                      : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate with AI
                </button>
                {showTooltip && (
                  <div className="absolute bottom-full right-0 mb-2 w-52 text-xs text-slate-300 bg-slate-800 border border-white/10 rounded-lg px-3 py-2 shadow-xl z-10">
                    Add your OpenRouter key in AI Outreach Settings on the home page.
                    <div className="absolute bottom-[-4px] right-4 w-2 h-2 bg-slate-800 border-r border-b border-white/10 rotate-45" />
                  </div>
                )}
              </div>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-sm rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
