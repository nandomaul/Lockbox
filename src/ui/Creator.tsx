export function Creator() {
  return (
    <>
    <main className="creator" id="creator" hidden>
        <div className="studio-toolbar">
          <div className="studio-heading">
            <h1 id="creator-title" tabIndex={-1}>Creator Mode</h1><span id="draft-name"></span>
          </div>
          <div className="studio-actions">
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
          <aside className="studio-sidebar" aria-label="Scene and clues">
            <div className="studio-section">
              <div className="panel-heading"><h2>Scene</h2></div>
              <button type="button" className="scene-file" id="choose-photo">
                <img id="editor-thumbnail" alt="" draggable="false" />
                <span>Upload photo</span>
                <svg className="icon" aria-hidden="true"><use href="#icon-photo"/></svg>
              </button>
              <div className="template-control">
                <label htmlFor="scene-template">Chapter sample</label>
                <select id="scene-template"></select>
                <button type="button" className="button button-studio" id="load-template" title="Replace the draft with this chapter sample">Use Sample</button>
              </div>
            </div>
            <div className="studio-section sidebar-clues">
              <div className="panel-heading">
                <h2>Objects</h2>
                <button type="button" className="button icon-button" id="add-clue" aria-label="Add object" title="Add object">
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
            <div className="canvas-heading">
              <h2 id="canvas-title">Scene canvas</h2>
              <button type="button" className="button button-studio" id="place-clue">
                <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg><span>Place hotspot</span>
              </button>
            </div>
            <div className="canvas-mat">
              <div className="editor-frame" id="editor-frame" tabIndex={0} aria-label="Scene canvas. While placing a hotspot, use the arrow keys to move the point and Enter to place it.">
                <img className="editor-photo" id="editor-photo" alt="Photo being edited." draggable="false" />
                <div className="editor-pins" id="editor-pins"></div>
                <div id="placement-cursor" className="placement-cursor" aria-hidden="true" hidden>+</div>
              </div>
            </div>
            <p className="canvas-feedback" id="canvas-feedback" aria-live="polite">Select a clue to edit or move its hotspot.</p>
          </section>

          <aside className="studio-inspector" aria-label="Properties">
            <section id="clue-inspector">
              <div className="inspector-heading">
                <svg className="icon" aria-hidden="true"><use href="#icon-lens"/></svg><h2>Object properties</h2>
              </div>
              <div className="inspector-grid">
                <label htmlFor="clue-title">Title</label>
                <input id="clue-title" maxLength={60} />
                <label htmlFor="clue-text">Discovery text</label>
                <textarea id="clue-text" rows={3} maxLength={240} />
                <label htmlFor="clue-digit" id="digit-label">Lock digit</label>
                <input id="clue-digit" className="digit-field" type="text" inputMode="numeric" maxLength={1} pattern="[0-9]" />
                <label htmlFor="interaction-type">Interaction type</label>
                <select id="interaction-type"></select>
                <label htmlFor="interaction-animation">Animation</label>
                <select id="interaction-animation"></select>
                <details className="interaction-details">
                  <summary>Conditions and rewards</summary>
                  <div className="inspector-grid">
                    <label htmlFor="interaction-state">Initial state</label>
                    <select id="interaction-state">
                      <option value="ready">Ready</option>
                      <option value="hidden">Hidden until triggered</option>
                      <option value="locked">Locked until requirement</option>
                    </select>
                    <label htmlFor="interaction-after">After object</label>
                    <select id="interaction-after"></select>
                    <label htmlFor="interaction-required">Required item</label>
                    <input id="interaction-required" maxLength={40} />
                    <label htmlFor="interaction-reward">Reward item</label>
                    <input id="interaction-reward" maxLength={40} />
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
              </div>
            </section>
            <p className="draft-feedback" id="draft-feedback" aria-live="polite"></p>
          </aside>
        </div>
      </main>
    </>
  );
}
