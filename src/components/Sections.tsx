import { useEffect, useRef, useState } from 'react'
import { asset, projectUrl } from '../asset'
import type { Media, Project } from '../data'
import { experience, extras, person, projects } from '../data'
import Arrow from './Arrow'
import Logo from './Logo'
import { useReveal } from './useReveal'

export function R({ as: Tag = 'div', className = '', children, ...rest }: { as?: 'div' | 'article' | 'a'; className?: string; children: React.ReactNode } & Record<string, unknown>) {
  const ref = useReveal<HTMLDivElement>()
  const T = Tag as 'div'
  return (
    <T ref={ref} className={`reveal ${className}`} {...rest}>
      {children}
    </T>
  )
}

function SectionTitle({ n, title, note }: { n: string; title: string; note?: string }) {
  return (
    <R className="tile flex items-end justify-between px-5 py-5 sm:px-7">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        <span className="mr-3 font-mono text-sm font-normal text-mute">{n}</span>
        {title}
      </h2>
      {note && <span className="label hidden sm:block">{note}</span>}
    </R>
  )
}

const isDrawing = (m: Media) => /cad|wiring/.test(m.src)

/** Loads nothing until scrolled into view, then plays muted (with controls so you can unmute); pauses when off screen. */
function LazyVideo({ m, className, onEnded }: { m: Media; className: string; onEnded?: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {})
        else v.pause()
      },
      { threshold: 0.35 },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return (
    <video
      ref={ref}
      src={asset(m.src)}
      poster={m.poster ? asset(m.poster) : undefined}
      className={className}
      muted
      loop={!onEnded}
      onEnded={onEnded}
      playsInline
      controls
      preload="none"
      aria-label={m.alt}
    />
  )
}

function MediaView({ m, className = '', onEnded }: { m: Media; className?: string; onEnded?: () => void }) {
  const fit = isDrawing(m) ? 'object-contain bg-white' : 'object-cover'
  return m.video ? (
    <LazyVideo m={m} className={`h-full w-full ${fit} ${className}`} onEnded={onEnded} />
  ) : (
    <img src={asset(m.src)} alt={m.alt} loading="lazy" className={`h-full w-full ${fit} ${className}`} />
  )
}

const PHOTO_MS = 4000
const VIDEO_MS = 18000

/** Moves to the next photo every 4s while the gallery is on screen. Videos play to the end (18s at most).
    Hovering pauses it; picking a thumbnail or touching a video's controls stops it. */
function useAutoAdvance(all: Media[], sel: number, setSel: (n: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const [paused, setPaused] = useState(false)
  const [stopped, setStopped] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const running = inView && !paused && !stopped && all.length > 1
  const isVideo = !!all[sel]?.video
  const next = (sel + 1) % (all.length || 1)
  useEffect(() => {
    if (!running) return
    const t = window.setTimeout(() => setSel(next), isVideo ? VIDEO_MS : PHOTO_MS)
    return () => window.clearTimeout(t)
  }, [running, isVideo, next, setSel])
  return {
    ref,
    stop: () => setStopped(true),
    onEnded: stopped || all.length < 2 ? undefined : () => setSel(next),
    hover: {
      onPointerEnter: (e: React.PointerEvent) => e.pointerType === 'mouse' && setPaused(true),
      onPointerLeave: () => setPaused(false),
    },
  }
}

export function ProjectTile({ p }: { p: Project }) {
  const all = p.cover ? [p.cover, ...p.gallery] : p.gallery
  const [sel, setSel] = useState(0)
  const cur: Media = all[sel]
  const auto = useAutoAdvance(all, sel, setSel)
  return (
    <article className="grid grid-cols-1 gap-3 lg:grid-cols-[1.35fr_1fr]">
      <R className="tile flex flex-col gap-3 p-3">
        <div
          ref={auto.ref}
          {...auto.hover}
          className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-white lg:aspect-auto lg:h-[34rem]"
        >
          <div className="flex h-full transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${sel * 100}%)` }}>
            {all.map((m, j) => (
              <div key={m.src} className="h-full w-full shrink-0" inert={j !== sel} onPointerDown={m.video ? auto.stop : undefined}>
                <MediaView m={m} onEnded={j === sel ? auto.onEnded : undefined} />
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${all.length}, minmax(0, 1fr))` }}>
          {all.map((m, j) => (
            <button
              key={m.src}
              type="button"
              onClick={() => {
                auto.stop()
                setSel(j)
              }}
              aria-label={`Show: ${m.caption ?? m.alt}`}
              className={`aspect-square overflow-hidden rounded-[10px] bg-white transition ${j === sel ? 'ring-2 ring-ink ring-offset-2 ring-offset-white/0' : 'opacity-60 hover:opacity-100'}`}
            >
              {m.video ? (
                <span className="flex h-full w-full items-center justify-center bg-ink font-mono text-[10px] uppercase tracking-widest text-paper">Video</span>
              ) : (
                <img src={asset(m.src)} alt="" loading="lazy" className={`h-full w-full ${isDrawing(m) ? 'object-contain' : 'object-cover'}`} />
              )}
            </button>
          ))}
        </div>
        {cur.caption && <p className="px-1 pb-1 text-xs text-mute">{cur.caption}</p>}
      </R>

      <R className="tile flex flex-col p-6 sm:p-8" style={{ '--d': '120ms' }}>
        <div className="flex items-start justify-between gap-4">
          <p className="label">
            {p.team}
            {p.date ? ` · ${p.date}` : ''}
          </p>
        </div>
        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{p.title}</h1>
        <p className="mt-1 text-sm text-mute">{p.context}</p>
        {p.logos && (
          <div className="mt-4 flex items-center gap-2">
            {p.logos.map((l) => (
              <img key={l.src} src={asset(l.src)} alt={l.alt} className="h-9 w-auto rounded-[8px]" />
            ))}
          </div>
        )}
        <p className="mt-5 leading-relaxed">{p.summary}</p>

        <div className="mt-7 space-y-6 text-sm leading-relaxed">
          {p.problem && (
            <div>
              <p className="label mb-2">Problem</p>
              <p>{p.problem}</p>
            </div>
          )}
          <div>
            <p className="label mb-2">What I did</p>
            <ul className="space-y-2">
              {p.did.map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-ink dot" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
          {p.result && (
            <div>
              <p className="label mb-2">Result</p>
              <p>{p.result}</p>
            </div>
          )}
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-8">
          {p.skills.map((s) => (
            <span key={s} className="chip rounded-full border border-line bg-paper px-3 py-1 text-xs">
              {s}
            </span>
          ))}
        </div>
      </R>
    </article>
  )
}

/** Home page: one picture per project. Each opens the project's own page. */
export function Projects() {
  return (
    <section id="projects" className="mx-auto flex max-w-[1600px] scroll-mt-4 flex-col gap-3 px-3 pt-16 sm:px-4 sm:pt-24">
      <SectionTitle n="01" title="Projects" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, i) => (
          <R as="a" key={p.id} href={projectUrl(p.id)} className="tile tile-hover group flex flex-col p-3" style={{ '--d': `${(i % 3) * 80}ms` }}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-white lg:aspect-auto lg:h-[min(25vh,19rem)]">
              <img src={asset(p.thumb.src)} alt={p.thumb.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              {p.status && <span className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1 text-xs font-medium text-paper">{p.status}</span>}
            </div>
            <div className="flex flex-1 items-start justify-between gap-4 px-2 pb-1 pt-4">
              <div>
                <h3 className="text-xl font-semibold tracking-tight">{p.title}</h3>
                <p className="mt-1 text-sm leading-snug text-mute">{p.blurb}</p>
              </div>
              <Arrow className="shrink-0" />
            </div>
          </R>
        ))}
      </div>
    </section>
  )
}

export function About() {
  const { education, award, skills } = extras
  return (
    <section id="about" className="mx-auto flex max-w-[1600px] scroll-mt-4 flex-col gap-3 px-3 pt-16 sm:px-4 sm:pt-24">
      <SectionTitle n="02" title="About" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <R className="tile p-6 sm:p-8 lg:col-span-2">
          <p className="label">Experience</p>
          <div className="rule mt-4 divide-y divide-line">
            {experience.map((e) => (
              <div key={e.org} className="grid gap-3 py-5 sm:grid-cols-[9rem_1fr]">
                <p className="font-mono text-xs text-mute sm:pt-1.5">{e.years}</p>
                <div>
                  <div className="flex items-center gap-3">
                    <Logo src={e.logo} name={e.org} className="h-10 w-10" />
                    <div>
                      <h3 className="text-xl font-semibold tracking-tight">{e.org}</h3>
                      <p className="text-sm text-mute">
                        {e.role} · {e.place}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed">
                    {e.points.map((x) => (
                      <li key={x} className="flex gap-3">
                        <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-ink dot" />
                        <span>{x}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </R>

        <div className="flex flex-col gap-3">
          <R className="tile p-6 sm:p-8">
            <p className="label">Education</p>
            <div className="mt-4 flex items-center gap-3">
              <Logo src={education.logo} name={education.school} className="h-12 w-12" />
              <div>
                <h3 className="text-xl font-semibold tracking-tight">{education.degree}</h3>
                <p className="text-sm">{education.school}</p>
              </div>
            </div>
            <p className="mt-3 text-sm font-medium">{education.sub}</p>
            <p className="mt-3 font-mono text-xs text-mute">{education.years}</p>
            <p className="label mt-5">Clubs</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {education.clubs.map((c) =>
                c.logo ? (
                  <span key={c.name} className="inline-flex h-8 items-center rounded-full bg-white px-3">
                    <img src={asset(c.logo)} alt={c.name} className="h-5 w-auto" />
                  </span>
                ) : (
                  <span key={c.name} className="inline-flex h-8 items-center rounded-full border border-line bg-paper px-3 text-xs">
                    {c.name}
                  </span>
                ),
              )}
            </div>
          </R>
          <R as="a" href={projectUrl('vex')} className="tile tile-vex group flex-1 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <Logo src={award.logo} name="VEX Robotics" dark className="h-10 w-10" />
                <p className="label">Award · {award.year}</p>
              </div>
              <Arrow />
            </div>
            <p className="mt-6 text-6xl font-semibold tracking-tight">2nd</p>
            <p className="text-sm opacity-70">in the world in driver skills</p>
            <p className="text-sm opacity-70">#7 of 6,383 teams in combined skills</p>
            <h3 className="mt-5 text-lg font-semibold">{award.title}</h3>
            <p className="mt-1 text-sm opacity-70">Team captain, design lead and programmer. See the robots →</p>
          </R>
        </div>

        <R className="tile p-6 sm:p-8 lg:col-span-3">
          <p className="label">Skills</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {skills.map((s) => (
              <div key={s.group}>
                <h3 className="font-semibold">{s.group}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{s.items}</p>
              </div>
            ))}
          </div>
        </R>
      </div>
    </section>
  )
}

export function Contact() {
  const links = [
    { label: 'LinkedIn', sub: 'in/yoobspark', href: person.linkedin, ext: true },
    { label: 'Email', sub: person.email, href: `mailto:${person.email}` },
    { label: 'Resume', sub: 'Download PDF', href: asset('resume.pdf'), ext: true },
  ]
  return (
    <section id="contact" className="mx-auto flex max-w-[1600px] scroll-mt-4 flex-col gap-3 px-3 pb-3 pt-16 sm:px-4 sm:pb-4 sm:pt-24">
      <SectionTitle n="03" title="Contact" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <R className="tile flex flex-col justify-between gap-10 p-6 sm:p-10 lg:col-span-2 lg:min-h-[22rem]">
          <p className="label">Open to Summer 2027 internships</p>
          <div>
            <p className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Need someone who can design it <span className="text-mute">and</span> build it? Let’s talk.
            </p>
            <a href={`mailto:${person.email}`} className="mt-6 inline-block break-all text-lg underline decoration-1 underline-offset-4 hover:opacity-60 sm:text-2xl">
              {person.email}
            </a>
          </div>
        </R>
        <div className="grid grid-cols-1 gap-3">
          {links.map((l) => (
            <R
              as="a"
              key={l.label}
              href={l.href}
              {...(l.ext ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="tile tile-hover group flex items-center justify-between p-6"
            >
              <div>
                <p className="text-xl font-semibold tracking-tight">{l.label}</p>
                <p className="mt-1 break-all text-sm opacity-60">{l.sub}</p>
              </div>
              <Arrow />
            </R>
          ))}
        </div>
      </div>
      <footer className="flex justify-between px-2 py-6 font-mono text-[11px] uppercase tracking-[0.14em] text-paper/50">
        <span>© {new Date().getFullYear()} Yoobin Park</span>
        <a href="#" className="hover:text-paper">Back to top ↑</a>
      </footer>
    </section>
  )
}
