import { lazy, Suspense } from 'react'
import { asset, projectUrl } from '../asset'
import type { Project } from '../data'
import { person, projects } from '../data'
import { ProjectTile } from './Sections'

const Actuators = lazy(() => import('./Actuators'))

/** A project's own page: nothing here but that project, plus links to the ones beside it. */
export default function ProjectPage({ p }: { p: Project }) {
  const i = projects.indexOf(p)
  const prev = projects[(i - 1 + projects.length) % projects.length]
  const next = projects[(i + 1) % projects.length]
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[1600px] flex-col gap-3 p-3 font-sans sm:p-4">
      <header className="tile flex items-center justify-between px-5 py-4 sm:px-7">
        <a href={asset('')} className="text-base font-bold tracking-tight sm:text-lg">
          {person.first} {person.last}
        </a>
        <nav className="flex gap-5 text-sm font-medium sm:gap-8">
          <a href={asset('#projects')} className="transition-opacity hover:opacity-60">All projects</a>
          <a href={asset('#contact')} className="transition-opacity hover:opacity-60">Contact</a>
        </nav>
      </header>
      {p.id === 'actuators' ? (
        <Suspense fallback={<div className="tile min-h-[80vh]" />}>
          <Actuators p={p} />
        </Suspense>
      ) : (
        <ProjectTile p={p} />
      )}
      <nav aria-label="More projects" className="mt-auto grid grid-cols-2 gap-3">
        {[
          { l: 'Previous', q: prev },
          { l: 'Next', q: next },
        ].map(({ l, q }, k) => (
          <a key={l} href={projectUrl(q.id)} className={`tile tile-hover flex flex-col px-5 py-4 sm:px-7 ${k ? 'items-end text-right' : ''}`}>
            <span className="text-sm text-mute">{l}</span>
            <span className="font-semibold tracking-tight sm:text-lg">{q.title}</span>
          </a>
        ))}
      </nav>
    </main>
  )
}
