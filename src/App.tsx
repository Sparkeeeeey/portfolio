import Hero from './components/Hero'
import ProjectPage from './components/ProjectPage'
import { useLiquidGlass } from './components/useLiquidGlass'
import { About, Contact, Projects } from './components/Sections'
import { projects } from './data'

export default function App({ skipIntro = false }: { skipIntro?: boolean }) {
  useLiquidGlass()
  // /portfolio/projects/<id>/ is that project's own page; everything else is the home page
  const id = /\/projects\/([^/]+)\/?$/.exec(window.location.pathname)?.[1]
  const project = projects.find((p) => p.id === id)
  if (project) return <ProjectPage p={project} />
  return (
    <main className="font-sans">
      <Hero skipIntro={skipIntro} />
      <Projects />
      <About />
      <Contact />
    </main>
  )
}
