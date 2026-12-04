export function Creator() {
  return (
    <>
    <main className="creator" id="creator" hidden>
        <div className="studio-toolbar">
          <div className="studio-heading">
            <h1 id="creator-title" tabIndex={-1}>Creator Studio</h1><span id="draft-name"></span>
          </div>
          <div className="studio-actions">
            <button type="button" className="button button-studio icon-only" id="undo" aria-label="Undo" title="Undo (Ctrl+Z)" disabled>
              <svg className="icon" aria-hidden="true"><use href="#icon-undo"/></svg><span>Undo</span>
            </button>
            <button type="button" className="button button-studio icon-only" id="redo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled>
              <svg className="icon" aria-hidden="true"><use href="#icon-redo"/></svg><span>Redo</span>
            </button>
            <button type="button" className="button button-studio icon-only" id="toggle-guide" aria-pressed="true" aria-controls="creator-guide" aria-label="Show the four steps" title="Show the four steps">
              <svg className="icon" aria-hidden="true"><use href="#icon-help"/></svg><span>Steps</span>
            </button>
            <button type="button" className="button button-studio" id="save-draft">
              <svg className="icon" aria-hidden="true"><use href="#icon-save"/></svg><span>Save</span>
            </button>
            <button type="button" className="button button-studio" id="export-experience">
              <svg className="icon" aria-hidden="true"><use href="#icon-download"/></svg><span>Export</span>
            </button>
            <button type="button" className="button button-studio" id="share-experience" hidden>
              <svg className="icon" aria-hidden="true"><use href="#icon-letter"/></svg><span>Share</span>
            </button>
            <button type="button" className="button button-brass" id="preview-experience">
              <svg className="icon" aria-hidden="true"><use href="#icon-play"/></svg><span>Play preview</span>
            </button>
          </div>
        </div>

        <div className="studio-grid">
          <aside className="studio-sidebar" aria-label="Photo and objects">
            <div className="studio-section">
              <div className="panel-heading"><h2>Photo</h2></div>
              <button type="button" className="scene-file" id="choose-photo">
                <img id="editor-thumbnail" alt="" draggable="false" />
                <span>Use my photo</span>
                <svg className="icon" aria-hidden="true"><use href="#icon-photo"/></svg>
              </button>
              <div className="template-control">
                <label htmlFor="scene-template">Start from</label>
                <select id="scene-template"></select>
                <button type="button" className="button button-studio" id="load-template" title="Replace the current mystery. You can undo it.">Start over</button>
              </div>
            </div>
            <div className="studio-section sidebar-clues">
              <div className="panel-heading">
                <h2>Objects</h2>
                <button type="button" className="button icon-button" id="add-clue" aria-label="Add an invisible spot on the photo" title="Add an invisible spot on the photo">
                  <svg className="icon" aria-hidden="true"><use href="#icon-plus"/></svg>
                </button>
              </div>
              <ol className="studio-clues" id="studio-clues"></ol>
            </div>
            <button type="button" className="studio-setting" id="edit-details">
              <svg className="icon" aria-hidden="true"><use href="#icon-letter"/></svg><span>Title, ending &amp; final letter</span>
            </button>
          </aside>

          <section className="studio-canvas" aria-labelledby="canvas-title">
            <section className="creator-guide" id="creator-guide" aria-labelledby="guide-title">
              <div className="creator-guide-heading">
                <h2 id="guide-title">Your mystery in four steps</h2>
                <button type="button" className="button icon-button" id="close-guide" aria-label="Hide the steps" title="Hide the steps">
                  <svg className="icon" aria-hidden="true"><use href="#icon-close"/></svg>
                </button>
              </div>
              <ol className="creator-guide-steps" id="guide-steps"></ol>
            </section>
            <div className="canvas-heading">
              <h2 id="canvas-title">Scene</h2>
              <div className="canvas-tools">
                <button type="button" className="button button-studio" id="test-light" aria-pressed="false" title="See the scene the way the player does">
                  <svg className="icon" aria-hidden="true"><use href="#icon-sigil"/></svg><span>Try the light</span>
                </button>
                <button type="button" className="button button-studio" id="place-clue">
                  <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg><span>Move spot</span>
                </button>
              </div>
            </div>
            <div className="asset-tray">
              <h3 id="library-title">Add an object</h3>
              <div id="asset-library" className="asset-library" role="list" aria-labelledby="library-title"></div>
            </div>
            <div className="canvas-mat">
              <div className="editor-frame" id="editor-frame" tabIndex={0} aria-describedby="canvas-keys" aria-label="Scene">
                <img className="editor-photo" id="editor-photo" alt="Photo being edited." draggable="false" />
                <svg className="editor-links" id="editor-links" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"></svg>
                <div className="editor-props" id="editor-props"></div>
                <div className="editor-pins" id="editor-pins"></div>
                <div className="editor-beam" id="editor-beam" aria-hidden="true"></div>
                <div id="placement-cursor" className="placement-cursor" aria-hidden="true" hidden>+</div>
              </div>
            </div>
            <p className="canvas-keys" id="canvas-keys">Drag objects to move them. Corner handle: size. Top handle: turn. Keyboard: arrows move, + and − resize, [ and ] turn, Delete removes.</p>
            <p className="canvas-touch-keys">Drag with one finger. Use the round handles to resize and turn.</p>
            <p className="canvas-feedback" id="canvas-feedback" aria-live="polite">Select an object to edit it.</p>
          </section>

          <aside className="studio-inspector" id="studio-inspector" aria-label="Object settings">
            <button type="button" className="sheet-toggle" id="sheet-toggle" aria-expanded="false" aria-controls="sheet-body">
              <span id="sheet-title">Settings</span>
              <svg className="icon" aria-hidden="true"><use href="#icon-up"/></svg>
            </button>
            <div className="sheet-body" id="sheet-body">
            <section id="clue-inspector">
              <div className="inspector-heading">
                <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg><h2 id="inspector-title">Object</h2>
                <button type="button" className="button button-studio inspector-play" id="test-animation" title="Play this object's animation on the canvas">
                  <svg className="icon" aria-hidden="true"><use href="#icon-play"/></svg><span>Play animation</span>
                </button>
              </div>
              <p className="object-flow" id="object-flow" aria-live="polite"></p>
              <div className="inspector-grid">
                <label htmlFor="clue-title">Name</label>
                <input id="clue-title" maxLength={60} />
              </div>
              <details className="inspector-section" id="section-does" open>
                <summary>What it does</summary>
                <div className="inspector-grid">
                  <label htmlFor="clue-text">Message the player reads</label>
                  <textarea id="clue-text" rows={3} maxLength={240} placeholder="Optional. A clue or your secret message." />
                  <label htmlFor="interaction-reward">Gives the player an item</label>
                  <input id="interaction-reward" maxLength={40} placeholder="Optional, e.g. Brass key" />
                  <label htmlFor="interaction-trigger">When found, it reveals</label>
                  <select id="interaction-trigger"></select>
                  <div className="digit-row" id="digit-row">
                    <label htmlFor="clue-digit" id="digit-label">Number for the lock</label>
                    <input id="clue-digit" className="digit-field" type="text" inputMode="numeric" maxLength={1} pattern="[0-9]" placeholder="–" />
                  </div>
                  <label className="check-row" id="final-row"><input type="checkbox" id="clue-final" /> Opening this object solves the mystery</label>
                  <label className="check-row" id="required-row"><input type="checkbox" id="clue-required" /> Needed to finish</label>
                </div>
              </details>
              <details className="inspector-section" id="section-conditions">
                <summary>How the player finds it</summary>
                <div className="inspector-grid">
                  <label htmlFor="interaction-required">Opens only with</label>
                  <select id="interaction-required"></select>
                  <label htmlFor="interaction-after">Opens only after</label>
                  <select id="interaction-after"></select>
                  <label className="check-row"><input type="checkbox" id="clue-hidden" /> Hidden until another object reveals it</label>
                  <label className="check-row" id="lens-row"><input type="checkbox" id="prop-lens" /> Only visible in the Ghost Lens light</label>
                </div>
              </details>
              <details className="inspector-section" id="prop-inspector">
                <summary>Appearance</summary>
                <div className="inspector-grid">
                  <label htmlFor="prop-scale">Size <output id="prop-scale-value" htmlFor="prop-scale"></output></label>
                  <input id="prop-scale" type="range" min={2} max={80} step={1} />
                  <label htmlFor="prop-rotation">Turn <output id="prop-rotation-value" htmlFor="prop-rotation"></output></label>
                  <input id="prop-rotation" type="range" min={-180} max={180} step={1} />
                  <label htmlFor="prop-brightness">Brightness <output id="prop-brightness-value" htmlFor="prop-brightness"></output></label>
                  <input id="prop-brightness" type="range" min={40} max={160} step={1} />
                  <label className="check-row"><input type="checkbox" id="prop-shadow" /> Soft shadow underneath</label>
                  <span className="inspector-label" id="prop-layer-label">In front or behind <output id="prop-layer-value"></output></span>
                  <div className="inspector-row" role="group" aria-labelledby="prop-layer-label">
                    <button type="button" className="button button-studio" id="prop-back">Send back</button>
                    <button type="button" className="button button-studio" id="prop-forward">Bring forward</button>
                  </div>
                </div>
              </details>
              <details className="inspector-section" id="section-advanced">
                <summary>Animation and more</summary>
                <div className="inspector-grid">
                  <label htmlFor="interaction-animation">Animation when found</label>
                  <select id="interaction-animation"></select>
                  <label htmlFor="interaction-type">Kind of object</label>
                  <select id="interaction-type"></select>
                  <p className="studio-hint">“Collect” objects leave the scene when the player picks them up.</p>
                </div>
              </details>
              <button type="button" className="button button-danger" id="remove-clue">
                <svg className="icon" aria-hidden="true"><use href="#icon-trash"/></svg><span>Remove object</span>
              </button>
            </section>

            <section id="details-inspector" hidden>
              <div className="inspector-heading">
                <svg className="icon" aria-hidden="true"><use href="#icon-letter"/></svg><h2>Title &amp; ending</h2>
              </div>
              <div className="inspector-grid">
                <label htmlFor="project-title">Mystery title</label>
                <input id="project-title" maxLength={70} />
                <label htmlFor="project-description">First line the player sees</label>
                <textarea id="project-description" rows={2} maxLength={180} />
                <label htmlFor="goal-mode">How the player wins</label>
                <select id="goal-mode">
                  <option value="unlock">Open the final object</option>
                  <option value="discover">Find the objects</option>
                  <option value="lock">Open a combination lock</option>
                </select>
                <div className="goal-target-row" id="goal-target-row">
                  <label htmlFor="goal-target">Final object</label>
                  <select id="goal-target"></select>
                </div>
                <p className="studio-hint" id="goal-hint"></p>
                <label htmlFor="project-reward">Final letter</label>
                <textarea id="project-reward" rows={5} maxLength={650} />
              </div>
            </section>
            <p className="draft-feedback" id="draft-feedback" aria-live="polite"></p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
