export default function Footer() {
  return (
    <footer>
      <div className="foot-inner">
        <div className="left">
          <a href="/" className="wordmark">
            <span className="glyph"></span>
            <span>PromptHire</span>
          </a>
          <div className="desc">
            A tiny tool for thoughtful first-round interviews. Open-source, free during beta.
          </div>
        </div>
        <div className="right">
          <div className="col">
            <h5>product</h5>
            <ul>
              <li>
                <a href="#generator">generator</a>
              </li>
              <li>
                <a href="#">changelog</a>
              </li>
              <li>
                <a href="#">api (soon)</a>
              </li>
            </ul>
          </div>
          <div className="col">
            <h5>about</h5>
            <ul>
              <li>
                <a href="#">how it works</a>
              </li>
              <li>
                <a href="#">prompt source</a>
              </li>
              <li>
                <a href="mailto:hi@prompthire.dev">contact</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="foot-stamp">
        <span>© 2026 PromptHire — built in a weekend.</span>
        <span>made with claude-haiku-4-5</span>
      </div>
    </footer>
  );
}
