export function Topbar() {
  return (
    <>
    <header className="topbar" id="topbar">
        <button type="button" className="brand" data-home aria-label="LOCKBOX home">
          <svg className="icon brand-mark" aria-hidden="true"><use href="#icon-brand"/></svg>
          <span>LOCKBOX</span>
        </button>
        <nav className="topbar-actions" aria-label="Page actions">
          <button type="button" className="button button-quiet" id="open-experience">
            <svg className="icon" aria-hidden="true"><use href="#icon-folder"/></svg><span>Open File</span>
          </button>
          <button type="button" className="button button-quiet" id="back-to-editor" hidden>
            <svg className="icon" aria-hidden="true"><use href="#icon-back"/></svg><span>Back to editor</span>
          </button>
          <button type="button" className="button button-quiet" id="restart" hidden>
            <svg className="icon" aria-hidden="true"><use href="#icon-restart"/></svg><span>Restart</span>
          </button>
        </nav>
      </header>
    </>
  );
}
