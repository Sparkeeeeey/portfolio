import { useEffect, useRef, useState } from 'react'
import type { Actuator } from '../actuators'
import { roles } from '../actuators'
import { asset } from '../asset'
import { ActuatorScene } from './actuatorScene'

/** The exploded view: plays on its own, or drag the slider / the model. */
export default function ActuatorViewer({ a }: { a: Actuator }) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<ActuatorScene | null>(null)
  const slider = useRef<HTMLInputElement>(null)
  const labelEls = useRef<(HTMLDivElement | null)[]>([])
  const tip = useRef<HTMLDivElement>(null)
  const turns = useRef<HTMLParagraphElement>(null)
  const [mode, setMode] = useState<'explode' | 'work'>('explode')
  const [playing, setPlaying] = useState(true)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const labels = a.slots.filter((s) => s.label)

  useEffect(() => {
    const el = host.current!
    let s: ActuatorScene
    try {
      s = new ActuatorScene(el, a, {
        onExplode: (e) => {
          if (slider.current) slider.current.value = String(Math.round(e * 100))
        },
        onLabels: (ls) =>
          ls.forEach((l, i) => {
            const d = labelEls.current[i]
            if (!d) return
            d.style.opacity = String(l.show)
            d.style.transform = `translate(${l.x}px, ${l.up ? l.y : l.y0 + 6}px)`
            d.style.setProperty('--h', `${Math.max(0, Math.abs(l.y - l.y0) - 6)}px`)
          }),
        onTurns: (m, o) => {
          const t = turns.current
          if (t) t.textContent = a.id === 'capstan' ? `Motor ${Math.round(m * 360)}°, output ${Math.round(o * 360)}°` : `Motor ${Math.abs(m).toFixed(1)} turns, output ${Math.abs(o).toFixed(2)}`
        },
        onHover: (h) => {
          const t = tip.current
          if (!t) return
          t.style.opacity = h ? '1' : '0'
          if (h) {
            t.textContent = h.name
            t.style.transform = `translate(${Math.min(h.x + 14, el.clientWidth - t.offsetWidth - 8)}px, ${Math.max(8, h.y - 34)}px)`
          }
        },
      })
    } catch {
      setState('failed') // no WebGL: show the still picture
      return
    }
    scene.current = s
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('film')) (window as unknown as { __act: ActuatorScene }).__act = s
    let gone = false
    s.init().then(
      () => !gone && setState('ready'),
      () => {
        if (gone) return
        s.dispose() // so the canvas does not block swipes over the still picture
        setState('failed')
      },
    )
    return () => {
      gone = true
      s.dispose()
    }
  }, [a])

  const present = new Set(['fixed', 'motor', 'input', 'output', 'bearing', a.id === 'capstan' ? 'rope' : 'gear'])
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Animation" className="flex gap-1 self-start rounded-full bg-ink/[0.07] p-1">
        {(['explode', 'work'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              scene.current?.setMode(m)
              setMode(m)
              setPlaying(true)
            }}
            className={`min-h-10 rounded-full px-4 text-sm font-medium transition-colors ${mode === m ? 'bg-white text-ink shadow-sm' : 'text-ink/60 hover:text-ink'}`}
          >
            {m === 'explode' ? 'Exploded view' : 'How it runs'}
          </button>
        ))}
      </div>
      <div ref={host} className="viewer relative aspect-[4/5] max-h-[60svh] w-full overflow-hidden rounded-[12px] sm:aspect-[16/9] lg:aspect-auto lg:max-h-none lg:h-[min(54vh,620px)] lg:min-h-[400px]" role="img" aria-label={`3D exploded view of the ${a.name.toLowerCase()} actuator`}>
        {state !== 'ready' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {state === 'failed' ? (
              <img src={asset(`img/act-${a.id}.webp`)} alt={`Exploded view of the ${a.name.toLowerCase()} actuator`} className="h-full w-full object-contain" />
            ) : (
              <p className="text-sm text-mute">Loading the 3D model</p>
            )}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 z-10 hidden lg:block" aria-hidden="true">
          {labels.map((l, i) => (
            <div key={a.id + i} ref={(d) => void (labelEls.current[i] = d)} className={`callout ${(l.up ?? i % 2 === 0) ? 'callout-up' : 'callout-down'}`} style={{ opacity: 0 }}>
              <span>{l.label}</span>
            </div>
          ))}
        </div>
        <div ref={tip} className="pointer-events-none absolute left-0 top-0 z-20 whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-xs text-paper opacity-0" />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-1">
        <button
          type="button"
          onClick={() => {
            const s = scene.current
            if (!s) return
            s.playing = !s.playing
            setPlaying(s.playing)
          }}
          className="min-h-11 w-24 rounded-full bg-ink text-sm font-medium text-paper hover:opacity-80"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        {mode === 'work' && <p ref={turns} className="text-sm tabular-nums" />}
        <label hidden={mode === 'work'} className="flex min-w-[15rem] flex-1 items-center gap-3 text-sm">
          <span>Together</span>
          <input
            ref={slider}
            type="range"
            min={0}
            max={100}
            defaultValue={0}
            aria-label="Pull the actuator apart"
            className="explode-range flex-1"
            onInput={(e) => {
              scene.current?.setExplode(Number(e.currentTarget.value) / 100)
              setPlaying(false)
            }}
          />
          <span>Apart</span>
        </label>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 px-1 pb-1 text-xs text-mute">
        {roles
          .filter((r) => present.has(r.id))
          .map((r) => (
            <li key={r.id} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full ring-1 ring-ink/30" style={{ background: r.color }} />
              {r.label}
            </li>
          ))}
      </ul>
    </div>
  )
}
