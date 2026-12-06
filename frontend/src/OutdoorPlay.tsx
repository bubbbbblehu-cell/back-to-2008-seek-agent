import { useEffect, useRef, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { AnimatedActor } from './AnimatedActor'
import type { GroundTarget } from './AnimatedActor'
import { slideRoute } from './data/animation'
import { firstRoute, gameSteps, heroHome, secondRoute, secondTurn, squares, standbyRoutes, start, wander } from './data/hopscotch'
import { hopscotchCommunity } from './data/hopscotchCommunity'
import type { HopMemory, HopscotchCommunitySource } from './data/hopscotchCommunity'

const width = 1672
const height = 941
const dimensions = { imageWidth: width, imageHeight: height }
const limit = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function OutdoorPlay({ canvas, slideTrigger }: { canvas: RefObject<HTMLDivElement | null>; slideTrigger: number }) {
  const target = useRef<GroundTarget | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<'choices' | 'memory' | null>(null)
  const [step, setStep] = useState<number | null>(null)
  const [jumping, setJumping] = useState(false)
  const [done, setDone] = useState(false)
  const [finishedSlide, setFinishedSlide] = useState(0)
  const sliding = slideTrigger !== finishedSlide
  const playing = step !== null

  useEffect(() => {
    if (panel) dialog.current?.showModal()
  }, [panel])

  useEffect(() => {
    const node = canvas.current
    if (!node || panel || playing || sliding) return
    function follow(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !node) return
      const rect = node.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      target.current = {
        x: limit((event.clientX - rect.left) / rect.width * width, 688, 1105),
        y: limit((event.clientY - rect.top) / rect.height * height, 684, 885),
      }
    }
    node.addEventListener('pointermove', follow)
    return () => node.removeEventListener('pointermove', follow)
  }, [canvas, panel, playing, sliding])

  function join() {
    setFinishedSlide(slideTrigger)
    setPanel(null)
    setDone(false)
    setJumping(false)
    setStep(0)
    target.current = { ...start, snap: true }
  }

  function hop() {
    if (step === null || jumping) return
    const square = gameSteps[step]
    setJumping(true)
    target.current = {
      x: square.x, y: square.y, hop: square.pose, facing: step >= squares.length - 1 ? 'left' : 'right',
      arrive: () => {
        setJumping(false)
        if (step === gameSteps.length - 1) {
          setDone(true)
          setStep(null)
        } else setStep(step + 1)
      },
    }
  }

  function exitGame() {
    setStep(null)
    setJumping(false)
    target.current = { ...heroHome }
  }

  return (
    <>
      <div className="courtyard-children" aria-hidden="true">
        <AnimatedActor {...dimensions} width={106} grounded route={playing ? standbyRoutes[0] : firstRoute} tone={18} />
        <AnimatedActor {...dimensions} width={99} grounded route={playing ? standbyRoutes[1] : secondRoute} startOffset={playing ? 0 : secondTurn} tone={-18} />
        {sliding && !playing ? (
          <AnimatedActor {...dimensions} width={110} route={slideRoute} trigger={slideTrigger} onRouteEnd={() => {
            target.current = { x: 698, y: 745, snap: true }
            setFinishedSlide(slideTrigger)
          }} />
        ) : (
          <div data-player><AnimatedActor {...dimensions} width={108} grounded route={wander} target={target} /></div>
        )}
      </div>
      {!playing && (
        <button type="button" className="hotspot hopscotch-hotspot" aria-label="跳房子"
          onClick={() => { setDone(false); setPanel('choices') }}>
          <span aria-hidden="true" className="hotspot-tip">跳房子</span>
        </button>
      )}
      {playing && (
        <div className="hopscotch-board" aria-label="跳格子">
          {squares.map((square, index) => {
            const active = square === gameSteps[step]
            return <button key={index} type="button" disabled={!active || jumping} data-next={active}
              aria-label={`跳到第 ${index + 1} 排${square.pose === 'hop-two' ? '双脚格' : '单脚格'}`}
              style={{
                left: `${(square.x - square.width / 2) / width * 100}%`,
                top: `${(square.y - square.height * 0.7) / height * 100}%`,
                width: `${square.width / width * 100}%`, height: `${square.height / height * 100}%`,
              }}
              onClick={hop}>{active && (square.pose === 'hop-two' ? '双脚' : '单脚')}</button>
          })}
          <div className="hopscotch-status">
            <span role="status">{step >= squares.length ? '返回起点：点亮起的格子' : '点亮起的格子，跳到最上面'}</span>
            <button type="button" disabled={jumping} onClick={hop}>跳下一格</button>
            <button type="button" onClick={exitGame}>结束游戏</button>
          </div>
        </div>
      )}
      {done && <div className="hopscotch-status" role="status">
        跳完一轮！ <button type="button" onClick={join}>再玩一轮</button>
        <button type="button" onClick={() => setDone(false)}>收起</button>
      </div>}
      {panel && (
        <dialog className="object-dialog hop-dialog" ref={dialog} aria-labelledby="hop-title"
          onCancel={event => { event.preventDefault(); setPanel(null) }}>
          <article className="object-detail">
            <button type="button" className="object-close" aria-label="关闭" onClick={() => setPanel(null)}>×</button>
            <h2 id="hop-title">{panel === 'choices' ? '跳房子' : '跳房子的共同记忆'}</h2>
            {panel === 'choices' ? <div className="hop-actions">
              <button type="button" onClick={join}>加入游戏</button>
              <button type="button" onClick={() => setPanel('memory')}>我也记得</button>
            </div> : <Community source={hopscotchCommunity} />}
          </article>
        </dialog>
      )}
    </>
  )
}

function Community({ source }: { source: HopscotchCommunitySource }) {
  const [entries, setEntries] = useState<HopMemory[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    source.list().then(items => { if (active) setEntries(items) }, () => { if (active) setError('暂时无法读取留言。') })
    return () => { active = false }
  }, [source])

  async function update(action: () => Promise<HopMemory[]>) {
    setBusy(true)
    setError('')
    try { setEntries(await action()); return true }
    catch { setError('暂时无法保存，请重试。'); return false }
    finally { setBusy(false) }
  }

  async function post(event: FormEvent) {
    event.preventDefault()
    if (draft.trim() && await update(() => source.post(draft))) setDraft('')
  }

  return (
    <>
      <p className="hop-community-note">演示社区 · 点赞和留言保存在当前浏览器会话</p>
      <ul className="hop-memories">
        {entries.map(entry => <li key={entry.id}>
          <small>{entry.author}</small>
          <p>{entry.text}</p>
          <button type="button" aria-pressed={entry.liked} disabled={busy}
            onClick={() => update(() => source.toggleLike(entry.id))}>点赞 {entry.likes}</button>
        </li>)}
      </ul>
      <form className="hop-form" onSubmit={post}>
        <label htmlFor="hop-note">你的跳房子回忆</label>
        <textarea id="hop-note" rows={2} maxLength={280} value={draft} onChange={event => setDraft(event.target.value)} />
        <button disabled={busy || !draft.trim()}>留言</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
