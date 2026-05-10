import { useState } from 'react';
import RepoPicker from './RepoPicker';

export default function Navbar() {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <>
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
            <button
              type="button"
              className="gh"
              onClick={() => setPickerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={pickerOpen}
            >
              github →
            </button>
          </div>
        </div>
      </nav>
      <RepoPicker open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </>
  );
}
