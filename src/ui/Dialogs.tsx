export function Dialogs() {
  return (
    <>
    <dialog className="modal lock-dialog" id="lock-dialog" aria-labelledby="lock-heading">
        <div className="lock-card">
          <button type="button" className="button icon-button dialog-close" id="close-lock" aria-label="Close lock">
            <svg className="icon" aria-hidden="true"><use href="#icon-close"/></svg>
          </button>
          <div id="lock-entry">
            <div className="lock-emblem"><svg className="icon" aria-hidden="true"><use href="#icon-lock"/></svg></div>
            <h2 id="lock-heading">Open the lock</h2>
            <p className="lock-instructions">Set the dials in the order recorded in your evidence.</p>
            <form id="lock-form">
              <div className="lock-plate" id="lock-plate"><div className="lock-dials" id="lock-dials"></div></div>
              <p className="lock-feedback" id="lock-feedback" aria-live="polite"></p>
              <button type="submit" className="button button-brass unlock-button">
                <span>Unlock</span><svg className="icon" aria-hidden="true"><use href="#icon-arrow"/></svg>
              </button>
            </form>
          </div>
          <div className="reward-card" id="reward-card" hidden>
            <div className="reward-seal"><svg className="icon" aria-hidden="true"><use href="#icon-sigil"/></svg></div>
            <p id="reward-status">Mystery complete</p>
            <h2 id="reward-heading" tabIndex={-1}>The letter inside</h2>
            <blockquote id="reward-text"></blockquote>
            <div className="reward-actions">
              <button type="button" className="button button-outline" id="play-again">
                <svg className="icon" aria-hidden="true"><use href="#icon-restart"/></svg><span>Play again</span>
              </button>
              <button type="button" className="button button-brass" id="reward-create" data-create>Create Mystery</button>
              <button type="button" className="button button-brass" id="continue-chapter" hidden>
                <span>Continue to Next Chapter</span><svg className="icon" aria-hidden="true"><use href="#icon-arrow"/></svg>
              </button>
            </div>
          </div>
        </div>
      </dialog>

      <dialog className="modal chapter-dialog" id="chapter-dialog" aria-labelledby="chapter-heading">
        <div className="chapter-card">
          <button type="button" className="button icon-button dialog-close" id="close-chapters" aria-label="Close chapters">
            <svg className="icon" aria-hidden="true"><use href="#icon-close"/></svg>
          </button>
          <h2 id="chapter-heading">Select Chapter</h2>
          <p id="chapter-status"></p>
          <ol id="chapter-list" className="chapter-list"></ol>
        </div>
      </dialog>

      <dialog className="modal note-dialog" id="note-dialog" aria-labelledby="note-heading">
        <div className="note-card">
          <button type="button" className="button icon-button dialog-close" id="close-note" aria-label="Close evidence">
            <svg className="icon" aria-hidden="true"><use href="#icon-close"/></svg>
          </button>
          <p className="mode-label" id="note-position"></p>
          <h2 id="note-heading"></h2>
          <p id="note-text" className="note-body"></p>
          <p id="note-digit" className="note-digit"></p>
        </div>
      </dialog>
    </>
  );
}
