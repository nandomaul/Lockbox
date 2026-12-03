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
            <button type="button" className="button button-studio" id="toggle-guide" aria-pressed="true" aria-controls="creator-guide">
              <svg className="icon" aria-hidden="true"><use href="#icon-help"/></svg><span>Guide</span>
            </button>
            <button type="button" className="button button-studio" id="save-draft">
              <svg className="icon" aria-hidden="true"><use href="#icon-save"/></svg><span>Save draft</span>
            </button>
            <button type="button" className="button button-studio" id="export-experience">
              <svg className="icon" aria-hidden="true"><use href="#icon-download"/></svg><span>Export</span>
            </button>
            <button type="button" className="button button-brass" id="preview-experience">
              <svg className="icon" aria-hidden="true"><use href="#icon-play"/></svg><span>Preview</span>
            </button>
          </div>
        </div>

        <div className="studio-grid">
          <aside className="studio-sidebar" aria-label="Scene, library and objects">
            <div className="studio-section">
              <div className="panel-heading"><h2>Scene</h2></div>
              <button type="button" className="scene-file" id="choose-photo">
                <img id="editor-thumbnail" alt="" draggable="false" />
                <span>Upload photo</span>
                <svg className="icon" aria-hidden="true"><use href="#icon-photo"/></svg>
              </button>
              <div className="template-control">
                <label htmlFor="scene-template">Template</label>
                <select id="scene-template"></select>
                <button type="button" className="button button-studio" id="load-template" title="Replace the draft with this template. You can undo it.">Use template</button>
              </div>
            </div>
            <div className="studio-section studio-library">
              <div className="panel-heading"><h2 id="library-title">Library</h2></div>
              <p className="studio-hint" id="library-hint">Drag an object onto the photo, or tap to add it.</p>
              <div id="asset-library" className="asset-library" role="list" aria-labelledby="library-title"></div>
            </div>
            <div className="studio-section sidebar-clues">
              <div className="panel-heading">
                <h2>Objects</h2>
                <button type="button" className="button icon-button" id="add-clue" aria-label="Add invisible hotspot" title="Add invisible hotspot">
                  <svg className="icon" aria-hidden="true"><use href="#icon-plus"/></svg>
                </button>
              </div>
              <ol className="studio-clues" id="studio-clues"></ol>
            </div>
            <button type="button" className="studio-setting" id="edit-details">
              <svg className="icon" aria-hidden="true"><use href="#icon-letter"/></svg><span>Mystery &amp; final letter</span>
            </button>
          </aside>

          <section className="studio-canvas" aria-labelledby="canvas-title">
            <section className="creator-guide" id="creator-guide" aria-labelledby="guide-title">
              <div className="creator-guide-heading">
                <h2 id="guide-title">Make your first mystery</h2>
                <button type="button" className="button icon-button" id="close-guide" aria-label="Hide guide" title="Hide guide">
                  <svg className="icon" aria-hidden="true"><use href="#icon-close"/></svg>
                </button>
              </div>
              <ol className="creator-guide-steps" id="guide-steps"></ol>
            </section>
            <div className="canvas-heading">
              <h2 id="canvas-title">Scene canvas</h2>
              <div className="canvas-tools">
                <button type="button" className="button button-studio" id="test-light" aria-pressed="false" title="Darken the scene and test it with the Ghost Lens">
                  <svg className="icon" aria-hidden="true"><use href="#icon-sigil"/></svg><span>Test light</span>
                </button>
                <button type="button" className="button button-studio" id="place-clue">
                  <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg><span>Place hotspot</span>
                </button>
              </div>
            </div>
            <div className="canvas-mat">
              <div className="editor-frame" id="editor-frame" tabIndex={0} aria-describedby="canvas-keys" aria-label="Scene canvas">
                <img className="editor-photo" id="editor-photo" alt="Photo being edited." draggable="false" />
                <svg className="editor-links" id="editor-links" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"></svg>
                <div className="editor-props" id="editor-props"></div>
                <div className="editor-pins" id="editor-pins"></div>
                <div className="editor-beam" id="editor-beam" aria-hidden="true"></div>
                <div id="placement-cursor" className="placement-cursor" aria-hidden="true" hidden>+</div>
              </div>
            </div>
            <p className="canvas-keys" id="canvas-keys">Drag to move. Use the corner handle to resize and the top handle to rotate. With the canvas focused: arrow keys move, + and − resize, [ and ] rotate, Page Up and Page Down change the layer, Delete removes.</p>
            <p className="canvas-feedback" id="canvas-feedback" aria-live="polite">Select an object to edit it.</p>
          </section>

          <aside className="studio-inspector" aria-label="Properties">
            <section id="clue-inspector">
              <div className="inspector-heading">
                <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg><h2>Object properties</h2>
              </div>
              <p className="object-flow" id="object-flow" aria-live="polite"></p>
              <div className="inspector-grid">
                <label htmlFor="clue-title">Title</label>
                <input id="clue-title" maxLength={60} />
                <label htmlFor="clue-text">Discovery text or secret message</label>
                <textarea id="clue-text" rows={3} maxLength={240} />
                <label htmlFor="clue-digit" id="digit-label">Lock digit</label>
                <input id="clue-digit" className="digit-field" type="text" inputMode="numeric" maxLength={1} pattern="[0-9]" />
                <fieldset className="inspector-fieldset" id="prop-inspector">
                  <legend>Appearance</legend>
                  <div className="inspector-grid">
                    <label htmlFor="prop-scale">Size <output id="prop-scale-value" htmlFor="prop-scale"></output></label>
                    <input id="prop-scale" type="range" min={2} max={80} step={1} />
                    <label htmlFor="prop-rotation">Rotation <output id="prop-rotation-value" htmlFor="prop-rotation"></output></label>
                    <input id="prop-rotation" type="range" min={-180} max={180} step={1} />
                    <span className="inspector-label" id="prop-layer-label">Layer <output id="prop-layer-value"></output></span>
                    <div className="inspector-row" role="group" aria-labelledby="prop-layer-label">
                      <button type="button" className="button button-studio" id="prop-back">Send back</button>
                      <button type="button" className="button button-studio" id="prop-forward">Bring forward</button>
                    </div>
                    <label htmlFor="prop-visibility">Visibility</label>
                    <select id="prop-visibility">
                      <option value="always">Always visible</option>
                      <option value="lens">Only under the Ghost Lens</option>
                    </select>
                  </div>
                </fieldset>
                <label htmlFor="interaction-type">Interaction type</label>
                <select id="interaction-type"></select>
                <label htmlFor="interaction-animation">Animation</label>
                <select id="interaction-animation"></select>
                <details className="interaction-details" open>
                  <summary>Conditions and items</summary>
                  <div className="inspector-grid">
                    <label htmlFor="interaction-reward">Gives item</label>
                    <input id="interaction-reward" maxLength={40} placeholder="e.g. Brass key" />
                    <label htmlFor="interaction-required">Unlocks with item</label>
                    <select id="interaction-required"></select>
                    <label htmlFor="interaction-after">After object</label>
                    <select id="interaction-after"></select>
                    <label htmlFor="interaction-state">Initial state</label>
                    <select id="interaction-state">
                      <option value="ready">Ready</option>
                      <option value="hidden">Hidden until revealed</option>
                      <option value="locked">Locked until requirement</option>
                    </select>
                    <label htmlFor="interaction-trigger">Reveal another object</label>
                    <select id="interaction-trigger"></select>
                  </div>
                </details>
                <button type="button" className="button button-danger" id="remove-clue">
                  <svg className="icon" aria-hidden="true"><use href="#icon-trash"/></svg><span>Remove object</span>
                </button>
              </div>
            </section>

            <section id="details-inspector" hidden>
              <div className="inspector-heading">
                <svg className="icon" aria-hidden="true"><use href="#icon-letter"/></svg><h2>Mystery details</h2>
              </div>
              <div className="inspector-grid">
                <label htmlFor="project-title">Mystery title</label>
                <input id="project-title" maxLength={70} />
                <label htmlFor="project-description">Opening line</label>
                <textarea id="project-description" rows={3} maxLength={180} />
                <label htmlFor="project-reward">Final letter</label>
                <textarea id="project-reward" rows={5} maxLength={650} />
                <p className="studio-hint">The lock opens with every object's digit in list order. The final letter appears when it opens.</p>
              </div>
            </section>
            <p className="draft-feedback" id="draft-feedback" aria-live="polite"></p>
          </aside>
        </div>
      </main>
    </>
  );
}
