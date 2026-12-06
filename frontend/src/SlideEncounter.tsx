import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'

type Result = {
  state: 'unmatched' | 'ask' | 'suggest' | 'waiting_consent' | 'connected' | 'demo_complete' | 'left'
  demo?: boolean
  demoMemory?: string
  token?: string
  question?: string
  message?: string
  proposal?: string
  icebreaker?: string
  activity?: string
}

const examples = [
  { id: 'lake', label: '湖边滑梯 · 体验追问' },
  { id: 'courtyard', label: '家属院晾衣场 · 直接匹配' },
  { id: 'backwards', label: '倒着滑 · 匹配共同玩法' },
] as const

type Action =
  | { action: 'start_demo'; example: typeof examples[number]['id'] }
  | { action: 'complete_demo'; proposal?: string }
  | { action: 'join'; memory: string; optIn: boolean }
  | { action: 'answer'; answer: 'yes' | 'no' | 'unsure' }
  | { action: 'agree'; proposal?: string }
  | { action: 'status' | 'search' | 'leave' }

const tokenKey = 'companion-2008-slide'
let participant: string | null = null
let demoToken: string | null = null
try { participant = sessionStorage.getItem(tokenKey) } catch { /* Storage can be disabled. */ }

function saveParticipant(token: string | null) {
  participant = token
  try {
    if (token) sessionStorage.setItem(tokenKey, token)
    else sessionStorage.removeItem(tokenKey)
  } catch { /* The tab can still participate until reload. */ }
}

export function SlideEncounter({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const [note, setNote] = useState('')
  const [optIn, setOptIn] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('')

  async function request(action: Action) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const headers = new Headers({ 'Content-Type': 'application/json' })
      const inDemo = action.action === 'start_demo' || result?.demo || (!participant && !!demoToken)
      const token = inDemo ? demoToken : participant
      if (token) headers.set('Authorization', 'Bearer ' + token)
      const response = await fetch('/api/meet', { method: 'POST', headers, body: JSON.stringify(action) })
      const body: Result = await response.json()
      if (response.status === 401 || body.state === 'left') {
        if (inDemo) demoToken = null
        else {
          saveParticipant(null)
          setNote('')
          setOptIn(false)
        }
        setMode('')
        setResult(null)
        return
      }
      if (!response.ok) throw Error(body.message || '请求失败')
      setMode(body.demo ? '' : response.headers.get('X-Meet-Mode') === 'live' ? '模型判断' : '规则模拟（mock）')
      if (body.token) {
        if (body.demo) demoToken = body.token
        else saveParticipant(body.token)
      }
      setResult(body)
    } catch {
      setError('暂时没连上相遇服务，请重试。')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    if (participant || demoToken) void request({ action: 'status' })
    return () => element?.close()
  }, [])

  function join(event: FormEvent) {
    event.preventDefault()
    void request({ action: 'join', memory: note.trim(), optIn })
  }

  return (
    <dialog ref={dialog} className="object-dialog slide-encounter" aria-labelledby="encounter-title"
      onCancel={event => { event.preventDefault(); if (!pending.current) onClose() }}>
      <article className="object-detail">
        <button type="button" className="object-close" aria-label="关闭" disabled={busy} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
        <h2 id="encounter-title">在滑梯旁留张纸条</h2>
        {result ? (
          <>
            <div aria-live="polite">
              {result.demo && <p><strong>模拟访客 · 单人演示</strong><br />示例纸条：“{result.demoMemory}”</p>}
              <p>{result.question || result.message}</p>
              {result.icebreaker && <p>你可以这样开口：“{result.icebreaker}”</p>}
              {result.state === 'waiting_consent' && <p>你已愿意，等待另一位自己选择。</p>}
              {result.state === 'connected' && <p>双方都愿意了。{result.activity}</p>}
              {result.state === 'demo_complete' && <p>演示完成。{result.activity}</p>}
            </div>
            <div className="encounter-actions">
              {result.state === 'ask' && (
                <>
                  <button disabled={busy} onClick={() => request({ action: 'answer', answer: 'yes' })}>记得有</button>
                  <button disabled={busy} onClick={() => request({ action: 'answer', answer: 'no' })}>不是</button>
                  <button disabled={busy} onClick={() => request({ action: 'answer', answer: 'unsure' })}>记不清</button>
                </>
              )}
              {result.state === 'suggest' && (result.demo ? (
                <button disabled={busy} onClick={() => request({ action: 'complete_demo', proposal: result.proposal })}>模拟双方愿意</button>
              ) : (
                <button disabled={busy} onClick={() => request({ action: 'agree', proposal: result.proposal })}>我愿意连接</button>
              ))}
              {!result.demo && <button disabled={busy} onClick={() => request({ action: 'search' })}>刷新进展</button>}
              <button disabled={busy} onClick={() => request({ action: 'leave' })}>
                {result.demo ? '结束演示' : '撤回并退出'}
              </button>
            </div>
          </>
        ) : participant ? (
          <button disabled={busy} onClick={() => request({ action: 'status' })}>查看我的纸条</button>
        ) : (
          <form className="encounter-form" onSubmit={join}>
            <label htmlFor="encounter-note">你还记得滑梯旁的什么？</label>
            <textarea id="encounter-note" rows={3} maxLength={500} value={note} onChange={event => setNote(event.target.value)} />
            <label><input type="checkbox" checked={optIn} onChange={event => setOptIn(event.target.checked)} /> 我愿意让向导用这句回忆寻找访客。</label>
            <small>请只写场景。对方只看到共同细节。启用模型时，模型会判断所述细节。</small>
            <button disabled={busy || !optIn || !note.trim()}>留下纸条并参与</button>
          </form>
        )}
        {(!result || result.state === 'unmatched' || result.state === 'demo_complete') && (
          <section className="encounter-examples" aria-label="单人演示">
            <p>用虚构纸条体验匹配，无需等待其他访客。</p>
            <div className="encounter-actions">
              {examples.map(({ id, label }) => (
                <button key={id} disabled={busy} onClick={() => request({ action: 'start_demo', example: id })}>{label}</button>
              ))}
            </div>
          </section>
        )}
        {error && <p role="alert">{error}</p>}
        {mode && <small>{mode} · 服务重启会清空本次参与</small>}
      </article>
    </dialog>
  )
}
