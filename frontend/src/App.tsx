import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { ArrowLeft, X } from 'lucide-react'
import { getMemories } from './data/memories'
import { getHotspots, scenes } from './data/scenes'
import type { Hotspot, SceneId, SceneObject } from './data/scenes'
import { OutdoorPlay } from './OutdoorPlay'
import { DeviceView, screenFocus } from './Devices'
import { Island } from './Island'
import { assetUrl } from './sceneAssets'
import { SlideEncounter } from './SlideEncounter'
import './styles.css'
import './agent.css'
import './outdoor.css'

type AppProps = {
  onObjectClick?: (object: SceneObject) => void
}

const sceneUrl = (id: SceneId) => assetUrl(scenes[id].image)

type View = SceneId | 'living/tv' | 'bedroom/computer' | 'bedroom/island'

const objectTitles = { camera: '照相机', fan: '电风扇', sofa: '沙发' }
type MemoryObject = keyof typeof objectTitles

const previousView = {
  living: { target: 'outdoor', label: '返回室外' },
  bedroom: { target: 'living', label: '返回客厅' },
  'living/tv': { target: 'living', label: '返回客厅' },
  'bedroom/computer': { target: 'bedroom', label: '返回卧室' },
  'bedroom/island': { target: 'bedroom/computer', label: '返回电脑' },
} satisfies Record<Exclude<View, 'outdoor'>, { target: View; label: string }>

function viewFromHash(): View {
  const hash = window.location.hash.slice(1)
  if (hash === 'living/computer') return 'bedroom/computer'
  if (hash === 'living/island') return 'bedroom/island'
  return Object.hasOwn(previousView, hash) ? hash as Exclude<View, 'outdoor'> : 'outdoor'
}

function resetParallax(stage: HTMLElement | null) {
  stage?.style.removeProperty('--look-x')
  stage?.style.removeProperty('--look-y')
}

export default function App({ onObjectClick }: AppProps) {
  const [view, setView] = useState(viewFromHash)
  const [waking, setWaking] = useState(() => !window.location.hash)
  const [encounterOpen, setEncounterOpen] = useState(false)
  const [evidence, setEvidence] = useState('')
  const wakeDialog = useRef<HTMLDialogElement>(null)
  const seekChat = useRef<{ openSeek(): void } | null>(null)
  const [memoryObject, setMemoryObject] = useState<MemoryObject | null>(null)
  const [slideTrigger, setSlideTrigger] = useState(0)
  const stageRef = useRef<HTMLElement>(null)
  const sceneId = view === 'outdoor' ? 'outdoor' : view.startsWith('bedroom') ? 'bedroom' : 'living'
  const device = view === 'living/tv' ? 'tv' : view === 'bedroom/computer' ? 'computer' : null
  const isIsland = view === 'bedroom/island'
  const back = view === 'outdoor' ? null : previousView[view]

  useEffect(() => {
    const syncScene = () => {
      resetParallax(stageRef.current)
      setView(viewFromHash())
      setEncounterOpen(false)
      setEvidence('')
      setMemoryObject(null)
      setSlideTrigger(0)
    }
    window.addEventListener('hashchange', syncScene)
    return () => window.removeEventListener('hashchange', syncScene)
  }, [])

  useEffect(() => {
    for (const id of sceneId === 'living' ? ['outdoor', 'bedroom'] as const : ['living'] as const) {
      const nextImage = new Image()
      nextImage.src = sceneUrl(id)
    }
  }, [sceneId])

  useEffect(() => {
    if (waking) wakeDialog.current?.showModal()
  }, [waking])

  function enter(nextView: View) {
    setWaking(false)
    navigate(nextView)
  }

  function openSeek() {
    const popup = (window as Window & {
      MemoryChat?: { mount(options: { onEvidence(id: string): void }): { openSeek(): void } }
    }).MemoryChat
    if (!seekChat.current && popup) {
      seekChat.current = popup.mount({
        async onEvidence(id) {
          try {
            const r = await fetch('/api/rooms/elephant-slide')
            if (!r.ok) throw Error('archive unavailable')
            const room = await r.json() as { items: { id: string; description: string }[] }
            setEvidence(room.items.find(item => item.id === id)?.description || '暂时找不到这条演示线索。')
          } catch { setEvidence('暂时打不开演示线索。') }
        },
      })
    }
    seekChat.current?.openSeek()
  }

  function navigate(nextView: View) {
    resetParallax(stageRef.current)
    setView(nextView)
    window.location.hash = nextView
    stageRef.current?.focus({ preventScroll: true })
  }

  function trackPointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || device || memoryObject) return
    const stage = event.currentTarget
    const { left, top, width, height } = stage.getBoundingClientRect()
    stage.style.setProperty('--look-x', ((event.clientX - left) / width * 2 - 1).toFixed(3))
    stage.style.setProperty('--look-y', ((event.clientY - top) / height * 2 - 1).toFixed(3))
  }

  useEffect(() => {
    if (!back || memoryObject) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') navigate(back.target)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [back, memoryObject])

  function activate({ action }: Hotspot) {
    if (action.kind === 'navigate') {
      navigate(action.destination)
      return
    }
    if (action.object === 'slide') setSlideTrigger(count => count + 1)
    if (action.object === 'television') navigate('living/tv')
    if (action.object === 'computer') navigate('bedroom/computer')
    if (action.object === 'camera' || action.object === 'fan' || action.object === 'sofa') {
      resetParallax(stageRef.current)
      setMemoryObject(action.object)
    }
    onObjectClick?.(action.object)
  }

  return (
    <div className="game" data-outdoor={view === 'outdoor'}>
      <header className="game-bar">
        <h1>还记得吗？</h1>
        {back && (
          <button className="back-button" type="button" onClick={() => navigate(back.target)}>
            <ArrowLeft size={15} aria-hidden="true" />
            {back.label}
          </button>
        )}
        {view === 'outdoor' && (
          <div className="encounter-toolbar">
            <button type="button" onClick={() => setEncounterOpen(true)}>在滑梯旁留张纸条</button>
            <button type="button" onClick={openSeek}>帮我找那座滑梯</button>
            {evidence && <span role="status">{evidence}</span>}
          </div>
        )}
      </header>
      {view === 'outdoor' && encounterOpen && <SlideEncounter onClose={() => setEncounterOpen(false)} />}
      {waking && (
        <dialog ref={wakeDialog} className="memory-chat wake-chat" aria-label="回到 2008"
          onCancel={event => event.preventDefault()}>
          <div className="mc-log">
            <p className="mc-msg mc-bot">Hi，你醒啦。现在是 2008 年。想先干嘛？</p>
            <div className="mc-actions" role="group" aria-label="选择接下来做什么">
              <button type="button" className="mc-action" onClick={() => enter('outdoor')}>出门找小朋友玩</button>
              <button type="button" className="mc-action" onClick={() => enter('living')}>打开电视看《快乐大本营》</button>
              <button type="button" className="mc-action" onClick={() => enter('bedroom')}>翻翻抽屉里的宝贝</button>
            </div>
          </div>
        </dialog>
      )}
      <main className="scene-stage" ref={stageRef} tabIndex={-1} data-parallax={!device}
        onPointerMove={trackPointer} onPointerLeave={event => resetParallax(event.currentTarget)}
        aria-label={isIsland ? '小游戏' : scenes[sceneId].label}>
        <AnimatePresence initial={false}>
          {isIsland
            ? <Island key="island" />
            : <SceneView key={sceneId} id={sceneId} device={device} slideTrigger={slideTrigger} onActivate={activate} />}
        </AnimatePresence>
        <AnimatePresence>
          {device && <DeviceView key={device} mode={device} onIsland={() => navigate('bedroom/island')} />}
        </AnimatePresence>
      </main>
      {memoryObject && <MemoryDialog object={memoryObject} onClose={() => setMemoryObject(null)} />}
    </div>
  )
}

function SceneView({ id, device, slideTrigger, onActivate }: {
  id: SceneId
  device: 'tv' | 'computer' | null
  slideTrigger: number
  onActivate: (hotspot: Hotspot) => void
}) {
  const scene = scenes[id]
  const canvas = useRef<HTMLDivElement>(null)
  const hotspots = getHotspots(id)
  const door = id === 'outdoor' ? hotspots.find(hotspot => hotspot.action.kind === 'navigate') : undefined
  const isPresent = useIsPresent()
  const reduceMotion = useReducedMotion()
  const [cameraAtRest, setCameraAtRest] = useState(!device)
  const frameStyle = {
    '--scene-ratio': scene.imageWidth / scene.imageHeight,
    '--parallax-art': `url("${sceneUrl(id)}")`,
  } as CSSProperties
  const lastDevice = useRef(device)
  if (device) lastDevice.current = device
  const focus = lastDevice.current && !reduceMotion ? screenFocus[lastDevice.current] : null
  const originX = focus ? focus.x / scene.imageWidth * 100 : 50
  const originY = focus ? focus.y / scene.imageHeight * 100 : 50

  return (
    <motion.div
      className="scene-frame"
      style={frameStyle}
      inert={!isPresent || Boolean(device) || (!reduceMotion && !cameraAtRest)}
      initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.012 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
    >
      <motion.div
        className="scene-camera"
        initial={false}
        onAnimationStart={() => {
          if (device) setCameraAtRest(false)
        }}
        onAnimationComplete={() => setCameraAtRest(!device)}
        style={{ transformOrigin: `${originX}% ${originY}%` }}
        animate={{ scale: device ? focus?.zoom ?? 1 : 1, x: `${device ? 50 - originX : 0}%`, y: `${device ? 50 - originY : 0}%` }}
        transition={{ duration: reduceMotion ? 0 : 0.53, ease: [0.22, 0.8, 0.22, 1] }}
      >
        <div className="parallax-canvas" ref={canvas}>
          <img
            className="scene-art"
            src={sceneUrl(id)}
            width={scene.imageWidth}
            height={scene.imageHeight}
            alt={scene.label}
            draggable={false}
          />
          {door && (
            <OutdoorPlay canvas={canvas} slideTrigger={slideTrigger}
              renderDoor={walkHome => <HotspotButton hotspot={door} onClick={walkHome} />}
              onEnter={() => onActivate(door)} />
          )}
          {hotspots.filter(hotspot => hotspot !== door).map(hotspot => (
            <HotspotButton key={hotspot.label} hotspot={hotspot} onClick={() => onActivate(hotspot)} />
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}

function HotspotButton({ hotspot, onClick }: { hotspot: Hotspot; onClick: () => void }) {
  const { left, top, width, height } = hotspot.bounds
  return (
    <button
      className={hotspot.propImage ? 'hotspot hotspot-foreground' : 'hotspot'}
      type="button"
      aria-label={hotspot.label}
      style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
      onClick={onClick}
    >
      {hotspot.propImage && (
        <img className="hotspot-prop" src={assetUrl(hotspot.propImage)} alt="" draggable={false} />
      )}
      <span className="hotspot-tip" aria-hidden="true">{hotspot.label}</span>
    </button>
  )
}

function MemoryDialog({ object, onClose }: { object: MemoryObject; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [memory] = getMemories('living', object)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="object-dialog"
      aria-labelledby="object-title"
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
    >
      <article className="object-detail">
        <button className="object-close" type="button" aria-label="关闭" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
        <h2 id="object-title">{objectTitles[object]}</h2>
        {object === 'camera' && <img className="object-camera" src={assetUrl('assets/sofa-camera.webp')} alt="银色照相机" />}
        <blockquote>{memory.content}</blockquote>
        <p className="object-byline">{memory.nickname} · {memory.city} · {memory.year}</p>
      </article>
    </dialog>
  )
}
