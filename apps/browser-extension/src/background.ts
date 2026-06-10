chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.sync.get({
    localEndpoint: "http://127.0.0.1:43142/api/summary",
    localToken: ""
  }).then((defaults) => {
    void chrome.storage.sync.set(defaults);
  });
});
