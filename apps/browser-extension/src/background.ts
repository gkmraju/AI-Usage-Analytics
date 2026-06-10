chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.sync.set({
    localEndpoint: "http://127.0.0.1:43142/api/summary"
  });
});
