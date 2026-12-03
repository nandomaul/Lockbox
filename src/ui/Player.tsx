export function Player() {
  return (
    <>
    <main className="player" id="player" hidden>
        <div className="player-inner" id="player-inner">
          <div className="player-top">
            <div className="player-heading">
              <p className="mode-label" id="player-mode-label">The mystery</p>
              <h1 id="player-title" tabIndex={-1}></h1>
              <p id="player-description" className="player-description"></p>
            </div>
            <button type="button" className="button button-outline button-hint" id="hint">
              <svg className="icon" aria-hidden="true"><use href="#icon-help"/></svg><span>Hint</span>
            </button>
          </div>

          <div className="scene-border">
            <div className="lens-surface player-scene" id="player-lens" data-fit="contain" tabIndex={0} aria-label="Explore the photo with the Ghost Lens. Use the arrow keys to move the light and Enter to take an illuminated clue. The Hint button can guide the light.">
              <img className="photo photo-dim" alt="The mystery scene." draggable="false" />
              <img className="photo photo-lit" alt="" draggable="false" aria-hidden="true" />
              <div className="shot-effects" id="player-effects" aria-hidden="true"></div>
              <div className="lens-markers"></div>
              <div className="lens-reticle" aria-hidden="true"><span></span></div>
            </div>
          </div>

          <div className="player-controls">
            <div className="evidence">
              <div className="evidence-header">
                <h2>Evidence</h2><p id="clue-count" aria-live="polite">0 / 3 found</p><p id="stage-lock-code" hidden></p>
              </div>
              <ol className="evidence-list" id="evidence-list" aria-label="Clues in lock order"></ol>
              <div className="inventory" id="inventory" hidden>
                <h3>Inventory</h3>
                <ul id="inventory-list" aria-label="Items you are carrying"></ul>
              </div>
            </div>
            <button type="button" className="button button-brass lock-button" id="open-lock" disabled>
              <svg className="icon" aria-hidden="true"><use href="#icon-lock"/></svg><span>Open the lock</span>
            </button>
          </div>
          <p className="player-feedback" id="player-feedback" aria-live="polite"></p>
        </div>
        <section className="cinematic-ending" id="cinematic-ending" aria-labelledby="ending-title" hidden>
          <div className="ending-copy">
            <p className="mode-label" id="ending-state"></p>
            <h1 id="ending-title" tabIndex={-1}>Mira’s final entry</h1>
            <blockquote id="ending-letter"></blockquote>
            <div className="ending-actions">
              <button type="button" className="button button-brass" data-home>Main Menu</button>
              <button type="button" className="button button-outline" id="replay-story">Replay Story</button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
