export default function Navbar() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <a href="/" className="wordmark">
          <span className="glyph"></span>
          <span>PromptHire</span>
        </a>
        <div className="nav-meta">
          <span className="build">
            <span className="dot"></span>v0.3 · public beta
          </span>
          <a className="gh" href="#">
            github →
          </a>
        </div>
      </div>
    </nav>
  );
}
