import { DEFAULT_SETTINGS } from '../config/rules.js';

let targetUrl = '';
let targetDomain = '';

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  targetUrl = urlParams.get('url') || 'Unknown Destination';
  
  try {
    const parsed = new URL(targetUrl.startsWith('http') ? targetUrl : 'https://' + targetUrl);
    targetDomain = parsed.hostname;
  } catch {
    targetDomain = targetUrl;
  }

  document.getElementById('targetUrl').textContent = targetUrl;

  // Setup buttons
  document.getElementById('safetyBtn').addEventListener('click', () => {
    window.history.back();
    setTimeout(() => {
      window.location.href = 'https://www.google.com';
    }, 400);
  });

  const advancedToggle = document.getElementById('advancedToggleBtn');
  advancedToggle.addEventListener('click', () => {
    const area = document.getElementById('advancedArea');
    area.classList.toggle('hidden');
  });

  document.getElementById('bypassBtn').addEventListener('click', async () => {
    chrome.runtime.sendMessage({
      type: 'DISMISS_WARNING_FOR_DOMAIN',
      domain: targetDomain
    }, () => {
      window.location.href = targetUrl;
    });
  });

  document.getElementById('allowlistBtn').addEventListener('click', async () => {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || DEFAULT_SETTINGS;
    const allowlist = settings.allowlist || [];

    if (!allowlist.includes(targetDomain)) {
      allowlist.push(targetDomain);
      settings.allowlist = allowlist;
      await chrome.storage.local.set({ settings });
    }

    const button=document.getElementById('allowlistBtn');
    button.textContent='Saved as familiar. Current warning still applies.';
    button.disabled=true;
  });

  // Run full analysis to display all signals and evidence
  await loadSignals();
});

async function loadSignals() {
  const tab = await chrome.tabs.getCurrent();
  const key = `warning_${tab?.id}`;

  const storage = await chrome.storage.session.get(key);
  const analysis = storage[key];

  const riskBadge = document.getElementById('riskBadge');

  if (!analysis || analysis.url !== targetUrl) {
    document.getElementById('targetScore').textContent = 'Unavailable';
    riskBadge.textContent = 'WARNING';
    document.getElementById('signalsList').textContent =
      'Original analysis is unavailable.';
    document.querySelector('.warning-title').textContent = 'Previous assessment unavailable';
    document.querySelector('.warning-statement').textContent =
      'The original evidence could not be recovered. This page cannot confirm the previous risk assessment.';
    document.querySelector('.advanced-warning').textContent =
      'Missing evidence does not establish whether the destination is safe or unsafe. Recheck the page before entering sensitive information.';
    return;
  }

  document.getElementById('targetScore').textContent =
    `${analysis.score} / 100`;

  riskBadge.textContent =
    analysis.verdict === 'DANGEROUS'
      ? 'CRITICAL RISK'
      : analysis.verdict.replace(/_/g, ' ');

  const listContainer = document.getElementById('signalsList');
  listContainer.textContent = '';
  if (analysis.tabnabbingReason) {
    const notice = document.createElement('p');
    notice.textContent = analysis.tabnabbingReason;
    listContainer.appendChild(notice);
  }

  if (!analysis.signals || analysis.signals.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.style.color = '#94A3B8';
    emptyDiv.style.fontSize = '12px';
    emptyDiv.textContent = 'No specific threat signals recorded.';
    listContainer.appendChild(emptyDiv);
    return;
  }

  for (const sig of analysis.signals) {
    const item = document.createElement('div');
    item.className = 'signal-item';

    const header = document.createElement('div');
    header.className = 'signal-item-header';

    const title = document.createElement('span');
    title.className = 'signal-item-title';
    title.textContent = sig.title;

    const sev = document.createElement('span');
    sev.className = 'signal-item-severity ' + sig.severity;
    sev.textContent = sig.severity;

    header.appendChild(title);
    header.appendChild(sev);

    const desc = document.createElement('p');
    desc.className = 'signal-item-desc';
    desc.textContent = sig.description;

    item.appendChild(header);
    item.appendChild(desc);
    listContainer.appendChild(item);
  }
}
