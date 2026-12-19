import { LgRigClient } from './rigClient.js';
import './components/home-page.js';
import './components/google-voice.js';
import './components/interactive-map.js';
import './components/lg-tools.js';
import './components/lg-settings.js';

const rig = new LgRigClient();
const wrapper = document.getElementById('page-wrapper');
const tabs = Array.from(document.querySelectorAll('#bottom-tabs .md-tab'));
const snackbar = document.getElementById('md-snackbar');
let snackTimer = null;

function toast(msg) {
  if (!snackbar) return;
  snackbar.textContent = msg;
  snackbar.classList.add('show');
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => snackbar.classList.remove('show'), 2800);
}

function setActiveTab(idx) {
  tabs.forEach((t, i) => {
    const active = i === idx;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  if (idx === 2) {
    document.querySelector('interactive-map')?.invalidateSize?.();
  }
}

function goToPage(idx) {
  const target = wrapper?.children?.[idx];
  if (!target) return;
  setActiveTab(idx);
  target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

// Mount all 5 native Web Component pages inside the horizontal scroll-snap wrapper
const ctx = { rig, toast, goToPage };
document.querySelector('home-page')?.init(ctx);
document.querySelector('google-voice')?.init(ctx);
document.querySelector('interactive-map')?.init(ctx);
document.querySelector('lg-tools')?.init(ctx);
document.querySelector('lg-settings')?.init(ctx);

// Wire Bottom Material 3 Tabs
tabs.forEach((tab) => {
  tab.addEventListener('click', () => goToPage(Number(tab.dataset.index)));
});

// Sync active bottom tab on horizontal swipe scroll-snap
let scrollRaf = null;
wrapper?.addEventListener(
  'scroll',
  () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = null;
      const w = wrapper.clientWidth || 1;
      const idx = Math.max(0, Math.min(tabs.length - 1, Math.round(wrapper.scrollLeft / w)));
      setActiveTab(idx);
    });
  },
  { passive: true }
);

// Register lightweight offline PWA service worker (always check for fresh updates)
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
}

// Auto-connect to saved or default LG Web rig
rig.connect();
