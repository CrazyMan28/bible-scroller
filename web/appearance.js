// Apply before the first paint. On Android use the phone's UI mode, including scheduled changes.
const preferredDark = window.matchMedia("(prefers-color-scheme: dark)");
function matchAppearance() {
  const dark = window.Closer?.isDark?.() ?? preferredDark.matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.toggleAttribute("data-still",window.Closer?.animationsEnabled?.()===false);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#101c1a" : "#f9f8f3";
  window.dispatchEvent(new Event("closer-theme"));
}
preferredDark.addEventListener("change",matchAppearance);
matchAppearance();
