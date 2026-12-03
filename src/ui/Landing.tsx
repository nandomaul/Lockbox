export function Landing() {
  return (
    <>
    <main className="landing" id="landing">
        <section className="hero" aria-labelledby="landing-title">
          <div className="lens-surface hero-art" id="landing-lens" data-fit="cover" tabIndex={0} aria-label="Ghost Lens. Use the arrow keys to move the light. Choose Open the box to enter.">
            <img className="photo photo-dim" alt="An antique letter box on a walnut desk beside a green archive lamp." draggable="false" width="1672" height="941" />
            <img className="photo photo-lit" alt="" draggable="false" aria-hidden="true" />
            <div className="shot-effects" id="landing-effects" aria-hidden="true"></div>
            <div className="hero-shade" aria-hidden="true"></div>
            <div className="lens-markers"></div>
            <div className="lens-reticle" aria-hidden="true"><span></span></div>
            <button type="button" className="hero-box-target" id="hero-lockbox" aria-label="Open the box" title="Open the box"></button>
          </div>
          <div className="hero-copy">
            <p className="hero-series"><span></span><b id="hero-series-text">The Forgotten Room</b></p>
            <h1 id="landing-title" tabIndex={-1}>Every secret<br /><em>deserves a story.</em></h1>
            <p className="hero-description" id="hero-summary">Follow Mira’s story through three chapters, or turn a photo into a mystery of your own.</p>
            <div className="hero-actions">
              <button type="button" className="button button-brass" id="enter-mystery">
                <span>Play Story</span><svg className="icon" aria-hidden="true"><use href="#icon-arrow"/></svg>
              </button>
              <button type="button" className="button button-outline" id="select-chapter">Select Chapter</button>
              <button type="button" className="button button-outline" data-create>Create Mystery</button>
            </div>
            <p className="story-status" id="story-status" aria-live="polite" hidden></p>
          </div>
          <div className="hero-toolbar">
            <div className="hero-instruction">
              <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg>
              <p id="hero-help"><span className="mouse-copy">Click the box to open it.</span><span className="touch-copy">Tap the box to open it.</span></p>
            </div>
            <button type="button" className="button button-lens" id="find-mark" aria-label="Aim the Ghost Lens at the box" title="Aim the light at the box">
              <i aria-hidden="true"></i><span>Ghost Lens</span>
            </button>
          </div>
        </section>
      </main>
    </>
  );
}
