import { useState } from 'react'
import type { ActuatorId } from '../actuators'
import { actuators, checks, costs, costTotal, motorSpecs, performance, tests } from '../actuators'
import { asset } from '../asset'
import type { Project } from '../data'
import ActuatorViewer from './ActuatorViewer'

const fromHash = (): ActuatorId => actuators.find((a) => a.id === location.hash.slice(1))?.id ?? 'planetary'

function Specs({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 py-2">
          <dt className="text-mute">{k}</dt>
          <dd className="text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function Actuators({ p }: { p: Project }) {
  const [id, setId] = useState<ActuatorId>(fromHash)
  const a = actuators.find((x) => x.id === id)!
  return (
    <article className="flex flex-col gap-3">
      <div className="tile grid gap-4 px-5 py-6 sm:px-7 lg:grid-cols-[1fr_1.4fr] lg:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{p.title}</h1>
          <p className="mt-2 text-sm text-mute">
            {p.team}, {p.date}. CAD is finished and the planetary's parts are ordered. Nothing is built or tested yet.
          </p>
        </div>
        <div className="max-w-[68ch] lg:justify-self-end">
          <p className="leading-relaxed">{p.summary}</p>
          <a href={asset('docs/robot-joint-actuators.pdf')} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-paper hover:opacity-80">
            Open the drawings and specs (PDF)
          </a>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3" role="group" aria-label="Choose an actuator">
        {actuators.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === id}
            onClick={() => {
              setId(x.id)
              history.replaceState(null, '', `#${x.id}`)
            }}
            className={`tile flex flex-col items-start gap-0.5 px-4 py-3 text-left sm:flex-row sm:items-baseline sm:justify-between sm:px-7 sm:py-4 ${x.id === id ? 'tile-vex' : 'tile-hover'}`}
          >
            <span className="font-semibold tracking-tight sm:text-xl">{x.name}</span>
            <span className="text-sm tabular-nums opacity-70">{x.ratio}:1</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[2.3fr_1fr]">
        <div className="tile min-w-0 p-3">
          <ActuatorViewer key={a.id} a={a} />
        </div>
        <div className="tile flex flex-col p-6">
          <h2 className="text-2xl font-semibold tracking-tight">{a.name}</h2>
          <p className="mt-3 text-sm leading-relaxed">{a.how}</p>
          <div className="mt-4">
            <Specs rows={a.specs} />
          </div>
          <div className="mt-auto grid gap-3 pt-5 text-sm leading-snug">
            <p>
              <span className="font-semibold">Strong point. </span>
              {a.strength}.
            </p>
            <p>
              <span className="font-semibold">Weak point. </span>
              {a.tradeoff}.
            </p>
          </div>
        </div>
      </div>

      <section className="tile p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight">Expected performance</h2>
        <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-mute">
          Calculated from the motor rating, before friction losses. The 10 A limit comes from the planetary gear teeth. The cycloidal and capstan still need their own strength check.
        </p>
        <table className="mt-5 w-full table-fixed border-collapse text-left text-xs sm:text-base">
          <thead>
            <tr className="border-b border-ink/30">
              <th scope="col" className="w-[34%] py-2 pr-2 font-normal text-mute sm:w-[40%]"><span className="sr-only">Measure</span></th>
              {actuators.map((x) => (
                <th key={x.id} scope="col" className="py-2 pr-2 font-semibold">{x.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {performance.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="py-2.5 pr-2 font-normal text-mute">{r.label}</th>
                {r.values.map((v, k) => (
                  <td key={k} className="py-2.5 pr-2 font-medium tabular-nums">{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="tile p-6 sm:p-8">
          <h2 className="mb-4 text-2xl font-semibold tracking-tight">Motor and controller</h2>
          <Specs rows={motorSpecs} />
        </section>
        <section className="tile p-6 sm:p-8">
          <h2 className="mb-4 text-2xl font-semibold tracking-tight">Cost of the first build</h2>
          <Specs rows={costs} />
          <p className="mt-1 flex justify-between border-t border-ink/40 pt-3 font-semibold">
            <span>Planetary, complete</span>
            <span className="tabular-nums">{costTotal}</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-mute">Prices paid December 24, 2026, except the estimates. The other two reuse the motor, controller, base and most of the screws.</p>
        </section>
        <section className="tile p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">Checked before printing</h2>
          <dl className="mt-4 grid gap-4 text-sm leading-relaxed">
            {checks.map((c) => (
              <div key={c.what}>
                <dt className="font-semibold">{c.what}</dt>
                <dd>{c.result}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="tile flex flex-col p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">Tests planned, and what I expect</h2>
          <dl className="mt-4 grid gap-4 text-sm leading-relaxed">
            {tests.map((c) => (
              <div key={c.what}>
                <dt className="font-semibold">{c.what}</dt>
                <dd>{c.expect}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-auto pt-6 text-sm leading-relaxed text-mute">Modeled in Onshape with AI-assisted FeatureScript. Every printed part fits a Bambu Lab A1 mini.</p>
        </section>
      </div>
    </article>
  )
}
