export default function Hero() {
  return (
    <section className="hero">
      <div>
        <h1 className="title">
          Interview questions, <span className="mark">written</span> for the role.
        </h1>
        <p className="dek">
          Type a job title. Get three thoughtful, role-specific questions you can actually use in a
          30-minute screen. No question banks, no generic checklists — just a small AI that thinks
          about what the role really needs.
        </p>
        <div className="hero-meta">
          <div>
            <b>built for</b>founders, recruiters, hiring managers
          </div>
          <div>
            <b>output</b>3 questions, ~6 sec average
          </div>
          <div>
            <b>model</b>Anthropic claude-haiku-4-5
          </div>
          <div>
            <b>cost</b>free during beta
          </div>
        </div>
      </div>

      <aside className="pitch" aria-hidden="true">
        <div className="head">
          <span className="t">~/prompthire</span>
          <span>readme</span>
        </div>
        <div className="row">
          <span className="arr">›</span>
          <span>one input — a job title.</span>
        </div>
        <div className="row">
          <span className="arr">›</span>
          <span>one output — three questions.</span>
        </div>
        <div className="row">
          <span className="arr">›</span>
          <span>each tagged with a focus area</span>
        </div>
        <div className="row">
          <span className="arr">&nbsp;</span>
          <span style={{ color: 'var(--color-fg-mute)' }}>
            &nbsp;&nbsp;and a one-line rationale.
          </span>
        </div>
        <p style={{ marginTop: '10px' }}>
          designed to slot into the first
          <br />
          screen of an interview loop.
        </p>
        <div className="foot">
          <span>v0.3 · 2026-05-09</span>
          <span>made by 1 person</span>
        </div>
      </aside>
    </section>
  );
}
