export function Hidden() {
  return (
    <>
    <input type="file" id="experience-input" accept=".lockbox,.json,application/json" hidden />
      <input type="file" id="photo-input" accept="image/jpeg,image/png,image/webp" hidden />
      <div className="toast" id="toast" role="status" hidden></div>
    </>
  );
}
