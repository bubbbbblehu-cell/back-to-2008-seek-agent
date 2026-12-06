import { useEffect, useRef, useState } from 'react'
import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Gamepad2, Pause, Play, Power, Volume2 } from 'lucide-react'
import { assetUrl } from './sceneAssets'
import { broadcastPosition, tvChannels } from './data/tvChannels'
import { TvCommunity } from './TvCommunity'

export const screenFocus = {
  tv: { x: 632, y: 391, zoom: 6.6 },
  computer: { x: 1040, y: 418, zoom: 7.2 },
}

export function DeviceView({ mode, onIsland }: { mode: 'tv' | 'computer'; onIsland: () => void }) {
  const reduceMotion = useReducedMotion()
  const isPresent = useIsPresent()
  return (
    <motion.div
      className={mode === 'tv' ? 'device-layer device-layer-tv' : 'device-layer'}
      inert={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.16, delay: 0 } }}
      transition={{ duration: reduceMotion ? 0 : 0.24, delay: reduceMotion ? 0 : 0.26 }}
    >
      {mode === 'tv' ? <Television /> : <Desktop onIsland={onIsland} />}
    </motion.div>
  )
}

function Television() {
  const [power, setPower] = useState(() => Boolean(tvChannels[0].source))
  const [channel, setChannel] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [signal, setSignal] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const [volume, setVolume] = useState(50)
  const [autoplayMuted, setAutoplayMuted] = useState(false)
  const [communityOpen, setCommunityOpen] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const station = tvChannels[channel]
  const source = station.source && (station.source.startsWith('https://') ? station.source : assetUrl(station.source))

  useEffect(() => {
    if (!power) return
    const timer = window.setTimeout(() => setSignal(true), 420)
    return () => window.clearTimeout(timer)
  }, [power, channel])

  useEffect(() => {
    const resync = () => {
      const player = video.current
      if (document.visibilityState === 'visible' && player && !player.paused && player.readyState > 0) {
        player.currentTime = broadcastPosition(player.duration)
      }
    }
    document.addEventListener('visibilitychange', resync)
    return () => document.removeEventListener('visibilitychange', resync)
  }, [])

  function resetSignal() {
    setSignal(false)
    setPlaying(false)
    setMediaError(false)
    setAutoplayMuted(false)
  }

  function changeChannel(increment: number) {
    resetSignal()
    setCommunityOpen(false)
    setChannel(current => (current + increment + tvChannels.length) % tvChannels.length)
  }

  async function tuneLive(player: HTMLVideoElement) {
    player.currentTime = broadcastPosition(player.duration)
    player.volume = volume / 100
    player.muted = volume === 0
    try {
      await player.play()
    } catch (error) {
      if (video.current !== player || !(error instanceof DOMException) || error.name !== 'NotAllowedError') return
      player.muted = true
      setAutoplayMuted(volume > 0)
      await player.play().catch(() => undefined)
    }
  }

  function changeVolume(next: number) {
    setVolume(next)
    setAutoplayMuted(false)
    if (video.current) {
      video.current.volume = next / 100
      video.current.muted = next === 0
    }
  }

  function togglePlayback() {
    const player = video.current
    if (!player) return
    if (!player.paused && autoplayMuted) changeVolume(volume)
    else if (!player.paused) player.pause()
    else void tuneLive(player)
  }

  return (
    <div className="tv-layout">
    <section className="television device-shell" aria-label="电视机近景">
      <div className="tv-screen" data-power={power ? 'on' : 'off'}>
        {power && (!signal || !source || mediaError) && <Snow />}
        {power && signal && source && !mediaError && (
          <video
            ref={video}
            key={station.id}
            src={source}
            preload="auto"
            playsInline
            loop
            aria-label={station.title}
            onLoadedMetadata={event => { void tuneLive(event.currentTarget) }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setMediaError(true)}
          />
        )}
        {power && <div className="tv-osd" aria-live="polite">CH{station.id} <span>《{station.title}》</span></div>}
        {power && signal && (!source || mediaError) && (
          <span className="tv-no-signal" role="status">{mediaError ? '节目暂不可播放' : '暂未接入节目视频'}</span>
        )}
        {!power && <span className="tv-off-label">电视已关机</span>}
      </div>
      <div className="tv-controls">
        <button className="tv-power" type="button" aria-pressed={power} onClick={() => { resetSignal(); setPower(!power) }}>
          <Power size={17} />{power ? '关机' : '开机'}
        </button>
        <div className="tv-channels" role="group" aria-label="切换频道">
          <button type="button" onClick={() => changeChannel(-1)} disabled={!power} aria-label="上一频道"><ChevronLeft size={17} /></button>
          <span>CH{station.id}</span>
          <button type="button" onClick={() => changeChannel(1)} disabled={!power} aria-label="下一频道"><ChevronRight size={17} /></button>
        </div>
        <button type="button" onClick={togglePlayback} disabled={!power || !signal || !source || mediaError}>
          {playing && autoplayMuted ? <><Volume2 size={16} />开启声音</> :
            playing ? <><Pause size={16} />暂停</> : <><Play size={16} />播放</>}
        </button>
      </div>
      <label className="tv-volume"><Volume2 size={16} /><span>音量</span>
        <input type="range" min={0} max={100} value={volume} onChange={event => changeVolume(event.target.valueAsNumber)} />
        <output>{volume}%</output>
      </label>
    </section>
    <TvCommunity key={station.id} station={station} open={communityOpen} setOpen={setCommunityOpen} />
    </div>
  )
}

function Snow() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    const pixels = context.createImageData(160, 100)
    const draw = () => {
      for (let offset = 0; offset < pixels.data.length; offset += 4) {
        const gray = Math.floor(35 + Math.random() * 160)
        pixels.data[offset] = gray
        pixels.data[offset + 1] = gray
        pixels.data[offset + 2] = gray
        pixels.data[offset + 3] = 255
      }
      context.putImageData(pixels, 0, 0)
    }
    draw()
    if (reduceMotion) return
    const timer = window.setInterval(draw, 85)
    return () => window.clearInterval(timer)
  }, [reduceMotion])

  return <canvas ref={canvas} className="tv-snow" width="160" height="100" aria-label="电视雪花" role="img" />
}

function Desktop({ onIsland }: { onIsland: () => void }) {
  return (
    <section className="desktop device-shell" aria-label="2000 年代电脑桌面">
      <div className="desktop-screen">
        <header className="desktop-bar"><span>我的小世界</span><span>2004</span></header>
        <div className="desktop-workspace">
          <button className="desktop-game" type="button" onClick={onIsland}>
            <span><Gamepad2 size={30} strokeWidth={1.7} /></span>
            <strong>小游戏</strong>
            <small>暖风邮岛</small>
          </button>
        </div>
        <footer className="desktop-bar desktop-status"><span>● 本地桌面</span><span>17:48</span></footer>
      </div>
      <span className="desktop-led" aria-hidden="true" />
    </section>
  )
}
