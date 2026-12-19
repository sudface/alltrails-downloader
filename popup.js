'use strict';

async function openPopup() {
  let route;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id != null && tab.url && new URL(tab.url).origin === 'https://www.alltrails.com') {
      const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['export.js'] });
      route = frame.result;
    }
  } catch {
    // Restricted tabs and tabs closed during detection have no available route.
  }
  document.querySelector('#loading').hidden = true;
  if (!route) {
    document.querySelector('#missing').hidden = false;
    return;
  }
  const { geojson, filename } = route;
  drawOverview(document.querySelector("#overview"), geojson);
  document.querySelector('#route-name').textContent = geojson.properties?.name || filename;
  document.querySelector('#ready').hidden = false;
  for (const button of document.querySelectorAll('button[value]')) {
    button.addEventListener('click', () => {
      const status = document.querySelector('#status');
      status.hidden = false;
      try {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(serializeRoute(geojson, button.value));
        link.download = filename + '.' + button.value;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        status.textContent = 'Download requested: ' + link.download;
      } catch {
        status.textContent = 'Export failed. Reopen the popup and try again.';
      }
    });
  }
}

openPopup();
