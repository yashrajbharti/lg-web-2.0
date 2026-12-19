import { LgRigClient } from './rigClient.js';
import './components/home-view.js';
import './components/steer-view.js';
import './components/kml-view.js';
import './components/voice-view.js';
import './components/tools-view.js';
import './components/connect-view.js';

const VIEW_TAGS = {
  home: 'lg-home-view',
  steer: 'lg-steer-view',
  kml: 'lg-kml-view',
  voice: 'lg-voice-view',
  tools: 'lg-tools-view',
  connect: 'lg-connect-view',
};

const rig = new LgRigClient();
const outlet = document.getElementById('view-outlet');
const toastEl = document.getElementById('m3-toast');
const connPill = document.getElementById('top-conn-pill');
const connDot = document.getElementById('top-conn-dot');
const connText = document.getElementById('top-conn-text');

let activeTab = 'home';
let toastTimer = null;

function toast(msg, kind = 'info') {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.className = `show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
}

function navigate(tab) {
  const next = VIEW_TAGS[tab] ? tab : 'home';
  activeTab = next;

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const isAct = btn.dataset.tab === next;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-current', isAct ? 'page' : 'false');
  });
  connPill?.classList.toggle('active', next === 'connect');

  if (outlet) {
    outlet.innerHTML = '';
    const el = document.createElement(VIEW_TAGS[next]);
    outlet.appendChild(el);
    el.init({ rig, toast, navigate });
    outlet.scrollTop = 0;
  }
}

function updateTopPill() {
  if (!connDot || !connText) return;
  const wsOk = rig.status.ws === 'connected';
  const httpOk = rig.status.http === 'connected';
  const online = wsOk || httpOk;
  const screens = rig.getScreenPeers().length || rig.status.httpScreenCount;

  connDot.className = `status-dot ${online ? 'ok' : 'warn'}`;
  connText.textContent = online
    ? screens > 0
      ? `${screens} ${screens === 1 ? 'Screen' : 'Screens'}`
      : 'Connected'
    : 'Connect';
}

document.getElementById('bottom-nav')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (!btn) return;
  navigate(btn.dataset.tab);
});

connPill?.addEventListener('click', () => {
  navigate(activeTab === 'connect' ? 'home' : 'connect');
});

rig.on('status', updateTopPill);
rig.on('peers', updateTopPill);

// Register PWA service worker cleanly when served over HTTP/HTTPS
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Mount initial view & auto-connect to saved/default rig
const startTab = new URLSearchParams(window.location.search).get('tab') || 'home';
navigate(startTab);
rig.connect();
