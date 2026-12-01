/** Scroll to a section and update the hash. Smoothness comes from global.css, which respects reduced motion. */
export function goToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ block: "start" });
  window.history.replaceState(null, "", `#${id}`);
}
