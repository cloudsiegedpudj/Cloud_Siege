type Milestone = {
  id: string
  title: string
  done: boolean
}

const MILESTONES: Milestone[] = [
  { id: 'M0', title: 'Scaffold', done: true },
  { id: 'M1', title: 'World state, map, rules, Red/Blue tools', done: false },
  { id: 'M2', title: 'Engine, match log, scripted bots, CLI', done: false },
  { id: 'M3', title: 'Scoring and report generation', done: false },
  { id: 'M4', title: 'FastAPI endpoints', done: false },
  { id: 'M5', title: 'React replay page from samples', done: false },
  { id: 'M6', title: 'React setup, report and history pages', done: false },
  { id: 'M7', title: 'Ollama LLM agents with trace logging', done: false },
  { id: 'M8', title: 'README and 10-match results summary', done: false },
]

function App() {
  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">
          <span className="brand-mark" aria-hidden="true" />
          CloudSiege
        </span>
        <span className="badge">M0 · scaffold</span>
      </header>

      <main className="content">
        <section className="hero" aria-labelledby="hero-heading">
          <p className="eyebrow">Red vs Blue · simulated AWS · hotel booking platform</p>
          <h1 id="hero-heading">CloudSiege</h1>
          <p className="lede">
            Red walks a breach chain from a public bucket to the guest database. Blue closes the path first. The
            cloud is a Python state object, so nothing here touches real AWS or paid APIs.
          </p>
          <ul className="teams" aria-label="Operators">
            <li className="team team-red">
              <span className="team-name">Red</span>
              <span>IQ · Thermite · Dokkaebi</span>
            </li>
            <li className="team team-blue">
              <span className="team-name">Blue</span>
              <span>Rook · Kaid · Valkyrie</span>
            </li>
          </ul>
        </section>

        <section className="milestones" aria-labelledby="milestones-heading">
          <h2 id="milestones-heading">Milestone log</h2>
          <ol className="milestone-list">
            {MILESTONES.map((milestone) => (
              <li key={milestone.id} className={milestone.done ? 'milestone done' : 'milestone'}>
                <span className="milestone-id">{milestone.id}</span>
                <span className="milestone-title">{milestone.title}</span>
                <span className="milestone-state">{milestone.done ? 'done' : 'planned'}</span>
              </li>
            ))}
          </ol>
          <p className="footnote">
            This page is placeholder for the M0 scaffold. The replay, setup, report and history pages arrive in
            M5–M6, backed by the API in M4.
          </p>
        </section>
      </main>
    </div>
  )
}

export default App
