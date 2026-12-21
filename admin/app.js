// Installable-app behaviour: download button, offline shell, Back button, refresh.
const $ = selector => document.querySelector(selector);
const agent = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inSocialApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(agent);
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/admin/sw.js').catch(() => {});

/* download */
const download = $('#download-app');
const help = $('#install-help');
let installPrompt = null;

function steps() {
  if (inSocialApp) return ['Open the menu in this app’s browser and choose “Open in browser”.', 'Then tap “Download app” again.'];
  if (isIOS) return ['Tap the Share button in your browser.', 'Choose “Add to Home Screen” (you may need to scroll down).', 'Tap “Add”, then open D&F Admin from your Home Screen and sign in.'];
  return ['Open your browser menu (⋮).', 'Choose “Install app” or “Add to Home screen”.', 'Confirm, then open D&F Admin from your apps.'];
}

download.hidden = isInstalled();
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  download.hidden = true;
  if (help.open) help.close();
});
download.addEventListener('click', async () => {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    try {
      await prompt.prompt();
      return;
    } catch { /* show the written steps instead */ }
  }
  $('#install-steps').replaceChildren(...steps().map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  help.showModal();
});
$('#install-close').addEventListener('click', () => help.close());

/* offline notice */
const offline = $('#offline-notice');
const showConnection = () => { offline.hidden = navigator.onLine; };
window.addEventListener('online', showConnection);
window.addEventListener('offline', showConnection);
showConnection();

/* the phone's Back button leaves the editor instead of closing the app */
const editorPanel = $('#editor-panel');
const listPanel = $('#products-panel');
const inEditor = () => !editorPanel.hidden;
let wasInEditor = inEditor();
new MutationObserver(() => {
  if (inEditor() === wasInEditor) return;
  wasInEditor = inEditor();
  if (wasInEditor) history.pushState({ editor: true }, '');
  else if (history.state?.editor) history.back();
}).observe(editorPanel, { attributes: true, attributeFilter: ['hidden'] });
window.addEventListener('popstate', () => {
  if (!inEditor()) return;
  $('#back-to-products').click();
  // still here and idle: the owner chose to keep editing (or a save is running)
  setTimeout(() => {
    if (inEditor() && !history.state?.editor) history.pushState({ editor: true }, '');
  }, 50);
});

/* refresh the list by button, or when returning to the app after a while */
$('#refresh-products').addEventListener('click', () => $('#list-retry').click());
let leftAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leftAt = Date.now();
  else if (leftAt && Date.now() - leftAt > 5 * 60 * 1000 && !listPanel.hidden) $('#list-retry').click();
});

/* "Add product" shortcut (long-press the app icon on Android) */
if (new URLSearchParams(location.search).has('new')) {
  history.replaceState(null, '', location.pathname);
  const open = () => {
    if (listPanel.hidden || $('#new-product').disabled) return false;
    $('#new-product').click();
    return true;
  };
  if (!open()) {
    const watcher = new MutationObserver(() => { if (open()) watcher.disconnect(); });
    watcher.observe(listPanel, { attributes: true, subtree: true, attributeFilter: ['hidden', 'disabled'] });
  }
}
