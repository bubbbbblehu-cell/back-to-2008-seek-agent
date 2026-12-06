import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode, RefObject } from 'react'
import { AnimatedActor } from './AnimatedActor'
import type { GroundTarget } from './AnimatedActor'
import { courtyardFriend, courtyardGirl, slideRoute } from './data/animation'
import { doorPath, firstRoute, gameSteps, heroHome, heroIdle, secondRoute, secondTurn, squares, standbyRoutes, start } from './data/hopscotch'
import { hopscotchCommunity } from './data/hopscotchCommunity'
import type { HopMemory, HopscotchCommunitySource } from './data/hopscotchCommunity'

const width = 1672
const height = 941
const dimensions = { imageWidth: width, imageHeight: height }
const limit = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

type Props = {
  canvas: RefObject<HTMLDivElement | null>
  slideTrigger: number
  renderDoor: (walkHome: () => void) => ReactNode
  onEnter: () => void
}

export function OutdoorPlay({ canvas, slideTrigger, renderDoor, onEnter }: Props) {
  const target = useRef<GroundTarget | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<'choices' | 'memory' | null>(null)
  const [step, setStep] = useState<number | null>(null)
  const [jumping, setJumping] = useState(false)
  const [done, setDone] = useState(false)
  const [finishedSlide, setFinishedSlide] = useState(0)
  const [entering, setEntering] = useState(false)
  const sliding = slideTrigger !== finishedSlide
  const playing = step !== null

  useEffect(() => {
    if (panel) dialog.current?.showModal()
  }, [panel])

  useEffect(() => {
    const node = canvas.current
    if (!node || panel || playing || sliding || entering) return
    function walk(event: MouseEvent) {
      if (!node || !(event.target instanceof Element) || event.target.closest('button, dialog')) return
      const rect = node.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = (event.clientX - rect.left) / rect.width * width
      const y = (event.clientY - rect.top) / rect.height * height
      // Keep ordinary destinations in the open courtyard, clear of the slide and stone furniture.
      if (x < 660 || x > 1130 || y < 650 || y > 905) return
      target.current = { x: limit(x, 688, 1105), y: limit(y, 684, 885) }
    }
    node.addEventListener('click', walk)
    return () => node.removeEventListener('click', walk)
  }, [canvas, panel, playing, sliding, entering])

  function walkHome() {
    if (entering) return
    setEntering(true)
    setFinishedSlide(slideTrigger)
    setStep(null)
    setJumping(false)
    setDone(false)
    function advance(index: number) {
      const next = doorPath[index]
      if (next) target.current = { ...next, arrive: () => advance(index + 1) }
      else onEnter()
    }
    advance(0)
  }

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
        <AnimatedActor {...dimensions} width={106} grounded route={playing ? standbyRoutes[0] : firstRoute} sprite={courtyardFriend} />
        <AnimatedActor {...dimensions} width={99} grounded route={playing ? standbyRoutes[1] : secondRoute} startOffset={playing ? 0 : secondTurn} sprite={courtyardGirl} />
        {sliding && !playing && !entering ? (
          <AnimatedActor {...dimensions} width={110} route={slideRoute} trigger={slideTrigger} onRouteEnd={() => {
            target.current = { x: 698, y: 745, snap: true }
            setFinishedSlide(slideTrigger)
          }} />
        ) : (
          <div data-player data-entering={entering || undefined}><AnimatedActor {...dimensions} width={108} grounded route={heroIdle} target={target} /></div>
        )}
      </div>
      {renderDoor(walkHome)}
      {!playing && !entering && (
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
