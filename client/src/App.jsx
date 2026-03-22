import VoiceAgent from './components/VoiceAgent';
import './App.css';

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID || 'agent_4901km7r7npye139nkg7r28j5px9';

const DEMO_QUERIES = [
  "What gauge wire for a 20-amp 120V circuit?",
  "Torque spec for 3/4 inch lag bolt into LVL beam?",
  "Refrigerant recovery requirements EPA 608?",
  "Minimum drain slope for 4 inch DWV pipe?",
  "Cat6 max run length without a repeater?",
];

export default function App() {
  return (
    <div className="app">
      {/* Top Bar */}
      <nav className="top-bar">
        <div className="top-bar-left">
          <div className="logo-mark">F</div>
          <div className="logo-text">
            Field<span>Brieff</span>
          </div>
        </div>
        <div className="status-chip online">
          <div className="status-dot" />
          Agent Online
        </div>
      </nav>

      {/* Main */}
      <main className="main-content">
        {/* Hero */}
        <section className="hero-section">
          <div className="hero-badge">Voice Intelligence</div>
          <h1>
            Ask a trade question.
            <br />
            Get a <span className="accent">cited answer</span>.
          </h1>
          <p className="hero-sub">
            Screen-free voice intelligence for field workers.
            Hands never stop. Gloves stay on.
          </p>
        </section>

        {/* Voice Console */}
        <VoiceAgent agentId={AGENT_ID} />

        {/* Phone Section */}
        <section className="phone-section">
          <div className="divider-text">or call directly</div>
          <div className="phone-card">
            <div className="phone-icon-wrap">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <div className="phone-info">
              <strong>+1 (254) 321-2650</strong>
              <div className="sub">Works on any phone. No app needed.</div>
            </div>
          </div>
        </section>

        {/* Sample Queries */}
        <section className="queries-section">
          <div className="queries-label">Try asking</div>
          <div className="queries-grid">
            {DEMO_QUERIES.map((q, i) => (
              <div className="query-chip" key={i}>"{q}"</div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          Built with <span>Firecrawl Search</span> + <span>ElevenLabs Conversational AI</span>
        </div>
      </footer>
    </div>
  );
}
