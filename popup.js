
const toggle = document.getElementById("enabled");

// Load the saved setting
chrome.storage.local.get(
  { enabled: true },
  (settings) => {
    toggle.checked = settings.enabled;
  }
);

// Save the setting when clicked
toggle.addEventListener("change", () => {
  chrome.storage.local.set({
    enabled: toggle.checked
  });
});
