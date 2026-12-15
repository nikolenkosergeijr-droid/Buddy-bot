
chrome.runtime.onInstalled.addListener(() => {
  console.log("Echo-Bot has been installed!");

  chrome.storage.local.get(
    { enabled: true },
    (settings) => {
      chrome.storage.local.set({
        enabled: settings.enabled
      });
    }
  );
});
