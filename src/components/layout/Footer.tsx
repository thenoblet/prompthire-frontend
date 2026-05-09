import { useReveal } from '@/hooks/useReveal';

const WORDMARK = 'prompthire.';

export default function Footer() {
  const wordmarkRef = useReveal<HTMLDivElement>(0.4);

  return (
    <footer className="foot">
      <div className="foot-mark">
        <div className="lockup">
          <span className="glyph" />
          <div>
            <div className="name">PromptHire</div>
            <div className="desc">
              A tiny tool for thoughtful first-round interviews. One job title in, three
              role-specific questions out. Open-source, free during beta.
            </div>
          </div>
        </div>
        <div>
          <h4>PRODUCT</h4>
          <ul>
            <li>
              <a href="#generator">Generator</a>
            </li>
            <li>
              <a href="#">Changelog</a>
            </li>
            <li>
              <a href="#">API (soon)</a>
            </li>
          </ul>
        </div>
        <div>
          <h4>RESOURCES</h4>
          <ul>
            <li>
              <a href="#">How it works</a>
            </li>
            <li>
              <a href="#">Prompt source</a>
            </li>
          </ul>
        </div>
        <div>
          <h4>COMPANY</h4>
          <ul>
            <li>
              <a href="mailto:hi@prompthire.dev">Contact</a>
            </li>
          </ul>
        </div>
      </div>
      <div ref={wordmarkRef} className="foot-wordmark" aria-label="prompthire">
        {Array.from(WORDMARK).map((ch, i) => (
          <span key={i} className="ltr" data-char={ch} aria-hidden="true">
            {ch}
          </span>
        ))}
      </div>
      <div className="foot-stamp">
        <span>© 2026 PromptHire — built in a weekend.</span>
        <span>made with claude-haiku-4-5</span>
      </div>
    </footer>
  );
}
