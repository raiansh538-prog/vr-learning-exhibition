/**
 * Main Application Bootstrap
 * Orchestrates the A-Frame WebXR scene, landing page, lazy-loaded stations,
 * Universal Learning System (Explore / Learn / Present), and responsive HUD.
 */

import { STATIONS_META, STATION_ORDER } from './data/stations-meta.js';
import { registerNavigationComponents, NAV_INPUT } from './components/navigation.js';
import { registerAnimationComponents } from './components/animation.js';
import { registerInteractionComponents, setGazeMode } from './components/interaction.js';
import { PresentationController } from './components/presentation.js';
import { buildExhibitionHall } from './stations/exhibition-hall.js';
import { createGalleryStation } from './stations/gallery.js';
import { createSolarSystemStation } from './stations/solar-system.js';
import { createTinkercadStation } from './stations/tinkercad-vr.js';
import { createInteractionStation } from './stations/interaction-zone.js';

const appState = {
  inScene: false,
  currentStation: 'hall',
  mode: 'explore', // 'explore' | 'learn' | 'present'
  sidebarCollapsed: false,
  dpadVisible: window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 820,
  vrSupported: false,
  exploredSkills: new Set(),
  builtStations: new Set()
};

const stationInstances = {};
let sceneEl = null;
let playerRigEl = null;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function markSkillExplored(skillId) {
  if (!skillId || appState.exploredSkills.has(skillId)) return;
  appState.exploredSkills.add(skillId);
  if (appState.mode === 'learn') {
    renderSidebarBody();
  }
}

const presentationCtrl = new PresentationController({
  stationsMeta: STATIONS_META,
  onHighlightSelector: (sel) => showToast(`Highlighted 3D target: ${sel}`),
  onShowCodeModal: (stationId) => openStationCodeModal(stationId)
});

/* ==========================================================================
   SCENE INITIALIZATION & LAZY STATION MOUNTING
   ========================================================================== */
function createAFrameScene() {
  const mount = document.getElementById('scene-mount');
  mount.innerHTML = `
    <a-scene id="vr-scene" renderer="antialias: true; colorManagement: true" webxr="optionalFeatures: local-floor, bounded-floor, hand-tracking">
      <a-assets id="exhibition-assets">
        <!-- Station 1 Artworks -->
        <img id="art-cosmic-horizon" src="./assets/images/art-cosmic-horizon.png" />
        <img id="art-bauhaus-study" src="./assets/images/art-bauhaus-study.png" />
        <img id="art-cyber-wave" src="./assets/images/art-cyber-wave.png" />
        <img id="art-harmonic-orbits" src="./assets/images/art-harmonic-orbits.png" />
        <img id="art-blueprint" src="./assets/images/art-blueprint.png" />
        <img id="art-aurora" src="./assets/images/art-aurora.png" />

        <!-- Shared Surface Textures -->
        <img id="tex-museum-floor" src="./assets/textures/museum-floor.png" />
        <img id="tex-lab-grid" src="./assets/textures/lab-grid.png" />

        <!-- Station 3 Local GLB Models -->
        <a-asset-item id="model-modern-house" src="./assets/models/modern-house.glb"></a-asset-item>
        <a-asset-item id="model-spaceship" src="./assets/models/spaceship.glb"></a-asset-item>
        <a-asset-item id="model-monument" src="./assets/models/monument.glb"></a-asset-item>
        <a-asset-item id="model-arch-pavilion" src="./assets/models/arch-pavilion.glb"></a-asset-item>
        <a-asset-item id="model-sphere-lowpoly" src="./assets/models/sphere-lowpoly.glb"></a-asset-item>
        <a-asset-item id="model-sphere-highpoly" src="./assets/models/sphere-highpoly.glb"></a-asset-item>
      </a-assets>

      <!-- Global Lighting & Sky -->
      <a-sky color="#050914"></a-sky>
      <a-light type="ambient" color="#dbeafe" intensity="0.72"></a-light>
      <a-light type="directional" color="#ffffff" intensity="0.85" position="4 9 6"></a-light>

      <!-- Mouse Raycaster for Desktop & Mobile Tap -->
      <a-entity id="mouse-cursor" cursor="rayOrigin: mouse; fuse: false" raycaster="objects: .interactive; far: 35; enabled: true"></a-entity>

      <!-- Player Camera Rig & VR Controllers -->
      <a-entity id="player-rig" position="0 0 6.5" exhibition-player="speed: 5.2; bounds: 21">
        <a-camera position="0 1.65 0" wasd-controls="enabled: false" look-controls="pointerLockEnabled: false">
          <a-entity id="gaze-cursor"
                    position="0 0 -1"
                    geometry="primitive: ring; radiusInner: 0.013; radiusOuter: 0.022"
                    material="color: #06b6d4; shader: flat; opacity: 0.9"
                    cursor="fuse: true; fuseTimeout: 1300"
                    raycaster="objects: .interactive; far: 35; enabled: false"
                    visible="false"
                    gaze-cursor-feedback></a-entity>
        </a-camera>
        <a-entity laser-controls="hand: left" raycaster="objects: .interactive; far: 35"></a-entity>
        <a-entity laser-controls="hand: right" raycaster="objects: .interactive; far: 35"></a-entity>
      </a-entity>

      <!-- Station Root Containers (Lazy-Built & Toggled) -->
      <a-entity id="station-hall" visible="true"></a-entity>
      <a-entity id="station-gallery" visible="false"></a-entity>
      <a-entity id="station-solar" visible="false"></a-entity>
      <a-entity id="station-tinkercad" visible="false"></a-entity>
      <a-entity id="station-interaction" visible="false"></a-entity>
    </a-scene>
  `;

  sceneEl = document.getElementById('vr-scene');
  playerRigEl = document.getElementById('player-rig');

  sceneEl.addEventListener('enter-vr', () => {
    setGazeMode(true);
    showToast('VR Mode Active — Gaze reticle & controllers enabled');
  });

  sceneEl.addEventListener('exit-vr', () => {
    setGazeMode(false);
  });

  // Create station controllers (only hall is built immediately; others lazy-build on first entry)
  stationInstances.gallery = createGalleryStation(document.getElementById('station-gallery'), {
    onSkillExplored: markSkillExplored,
    onPanelUpdate: () => appState.currentStation === 'gallery' && appState.mode === 'explore' && renderSidebarBody()
  });
  stationInstances.solar = createSolarSystemStation(document.getElementById('station-solar'), {
    onSkillExplored: markSkillExplored,
    onPanelUpdate: () => appState.currentStation === 'solar' && appState.mode === 'explore' && renderSidebarBody()
  });
  stationInstances.tinkercad = createTinkercadStation(document.getElementById('station-tinkercad'), {
    onSkillExplored: markSkillExplored,
    onPanelUpdate: () => appState.currentStation === 'tinkercad' && appState.mode === 'explore' && renderSidebarBody()
  });
  stationInstances.interaction = createInteractionStation(document.getElementById('station-interaction'), {
    onSkillExplored: markSkillExplored,
    onPanelUpdate: () => appState.currentStation === 'interaction' && appState.mode === 'explore' && renderSidebarBody()
  });

  if (sceneEl.hasLoaded) {
    buildStationIfNeeded('hall');
  } else {
    sceneEl.addEventListener('loaded', () => buildStationIfNeeded('hall'), { once: true });
  }
}

function buildStationIfNeeded(stationId) {
  if (appState.builtStations.has(stationId)) return;
  if (sceneEl && !sceneEl.hasLoaded) {
    sceneEl.addEventListener('loaded', () => buildStationIfNeeded(stationId), { once: true });
    return;
  }
  if (stationId === 'hall') {
    buildExhibitionHall(document.getElementById('station-hall'), {
      onEnterStation: (id) => enterStation(id)
    });
  } else if (stationInstances[stationId]) {
    stationInstances[stationId].build();
  }
  appState.builtStations.add(stationId);
}

/* ==========================================================================
   STATION NAVIGATION & MODE SWITCHING
   ========================================================================== */
function enterExhibition(stationId = 'hall') {
  appState.inScene = true;
  document.getElementById('landing-overlay').classList.add('hidden');
  document.getElementById('hud-navbar').classList.remove('hidden');
  document.getElementById('station-float-banner').classList.remove('hidden');
  updateSidebarVisibility();
  updateDpadVisibility();
  enterStation(stationId);
}

function returnToLanding() {
  appState.inScene = false;
  presentationCtrl.clearHighlight();
  document.getElementById('landing-overlay').classList.remove('hidden');
  document.getElementById('hud-navbar').classList.add('hidden');
  document.getElementById('hud-sidebar').classList.add('hidden');
  document.getElementById('sidebar-open-fab').classList.add('hidden');
  document.getElementById('station-float-banner').classList.add('hidden');
  document.getElementById('mobile-dpad').classList.add('hidden');
}

function enterStation(stationId) {
  if (!STATIONS_META[stationId]) return;
  buildStationIfNeeded(stationId);

  appState.currentStation = stationId;
  presentationCtrl.setStation(stationId);

  // Toggle station visibility so only the active environment renders
  STATION_ORDER.forEach((id) => {
    const el = document.getElementById(`station-${id}`);
    if (el) el.setAttribute('visible', id === stationId ? 'true' : 'false');
  });

  // Reset player rig position & look orientation cleanly
  if (playerRigEl) {
    const spawn = stationId === 'hall' ? '0 0 6.5' : stationInstances[stationId].spawnPosition;
    const bounds = stationId === 'hall' ? 21 : stationInstances[stationId].bounds;
    playerRigEl.setAttribute('position', spawn);
    NAV_INPUT.bounds = bounds;
    const camEl = playerRigEl.querySelector('a-camera');
    if (camEl && camEl.components['look-controls']) {
      camEl.components['look-controls'].pitchObject.rotation.x = 0;
      camEl.components['look-controls'].yawObject.rotation.y = 0;
    }
  }

  // Update active pill
  document.querySelectorAll('.station-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.station === stationId);
  });

  const meta = STATIONS_META[stationId];
  document.getElementById('sidebar-kicker').textContent =
    stationId === 'hall' ? 'CENTRAL EXHIBITION HUB' : `STATION ${meta.number}`;
  document.getElementById('sidebar-title').textContent = meta.name;

  renderSidebarBody();
  showToast(`Entered ${meta.name}`);
}

function setMode(mode) {
  appState.mode = mode;
  if (mode !== 'present') presentationCtrl.clearHighlight();

  document.querySelectorAll('.mode-btn, .sidebar-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  if (appState.sidebarCollapsed) {
    appState.sidebarCollapsed = false;
    updateSidebarVisibility();
  }
  renderSidebarBody();
}

function updateSidebarVisibility() {
  const sidebar = document.getElementById('hud-sidebar');
  const fab = document.getElementById('sidebar-open-fab');
  if (!appState.inScene) return;

  sidebar.classList.remove('hidden');
  sidebar.classList.toggle('collapsed', appState.sidebarCollapsed);
  fab.classList.toggle('hidden', !appState.sidebarCollapsed);
}

function updateDpadVisibility() {
  const dpad = document.getElementById('mobile-dpad');
  dpad.classList.toggle('hidden', !(appState.inScene && appState.dpadVisible));
}

/* ==========================================================================
   UNIVERSAL LEARNING & SIDEBAR RENDERING
   ========================================================================== */
function renderSidebarBody() {
  const body = document.getElementById('sidebar-body');
  if (!body) return;
  const stationId = appState.currentStation;
  const meta = STATIONS_META[stationId];

  if (appState.mode === 'explore') {
    if (stationId === 'hall') {
      renderHallExplorePanel(body);
    } else if (stationInstances[stationId]) {
      stationInstances[stationId].renderControls(body);
    }
    return;
  }

  if (appState.mode === 'learn') {
    renderLearnPanel(body, meta);
    return;
  }

  if (appState.mode === 'present') {
    presentationCtrl.renderPanel(body, () => renderSidebarBody());
  }
}

function renderHallExplorePanel(container) {
  container.innerHTML = `
    <div class="panel-section">
      <h4>Exhibition Hall Directory</h4>
      <p class="panel-note">
        Walk to any glowing 3D portal using <strong>WASD</strong> / Arrow keys (or the mobile pad), gaze at a portal in VR, or jump directly below:
      </p>
      <div class="btn-row" style="flex-direction:column;">
        ${['gallery', 'solar', 'tinkercad', 'interaction']
          .map((id) => {
            const m = STATIONS_META[id];
            return `<button class="btn btn-sm btn-secondary" data-jump="${id}" style="justify-content:flex-start;">
              <strong style="color:${m.accent};">Station ${m.number}:</strong> ${m.name}
            </button>`;
          })
          .join('')}
      </div>
    </div>
    <div class="panel-section">
      <h4>Three Viewing Modes</h4>
      <p class="panel-note">
        <strong>1. Explore:</strong> Interact freely with 3D demonstrations.<br/>
        <strong>2. Learn:</strong> Study concepts, skills checklist & real code.<br/>
        <strong>3. Present:</strong> Step-by-step student presenter scripts & FAQs.
      </p>
    </div>
  `;
  container.querySelectorAll('[data-jump]').forEach((b) => {
    b.addEventListener('click', () => enterStation(b.dataset.jump));
  });
}

function renderLearnPanel(container, meta) {
  const total = meta.skillsDetail.length;
  const doneCount = meta.skillsDetail.filter((s) => appState.exploredSkills.has(s.id)).length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  container.innerHTML = '';

  // Progress Checklist
  const progCard = document.createElement('div');
  progCard.className = 'panel-section';
  progCard.innerHTML = `
    <h4>${meta.learningTitle}</h4>
    <p class="panel-note">${meta.quickExplanation}</p>
    <div class="control-label"><span>Skills Explored in This Station</span><strong>${doneCount} / ${total} (${pct}%)</strong></div>
    <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
    <div>
      ${meta.skillsDetail
        .map((sk) => {
          const explored = appState.exploredSkills.has(sk.id);
          return `
          <div class="checklist-item ${explored ? 'explored' : ''}">
            <span class="checklist-badge">${explored ? '✓' : ''}</span>
            <span>${sk.label}</span>
          </div>`;
        })
        .join('')}
    </div>
  `;
  container.appendChild(progCard);

  // Skill Breakdown Cards with Actual Code Snippets
  meta.skillsDetail.forEach((sk) => {
    const card = document.createElement('div');
    card.className = 'panel-section';
    card.innerHTML = `
      <h4>${sk.label}</h4>
      <p class="panel-note"><strong>Definition:</strong> ${sk.definition}</p>
      <p class="panel-note"><strong>Working Example:</strong> ${sk.example}</p>
      <div class="code-label">${escapeHtml(sk.codeLang)}</div>
      <pre class="code-block">${escapeHtml(sk.code)}</pre>
      <button class="btn btn-sm btn-secondary mark-skill-btn">${
        appState.exploredSkills.has(sk.id) ? '✓ Skill Explored' : 'Mark Skill as Reviewed'
      }</button>
    `;
    card.querySelector('.mark-skill-btn').addEventListener('click', () => {
      appState.exploredSkills.add(sk.id);
      renderSidebarBody();
    });
    container.appendChild(card);
  });
}

/* ==========================================================================
   LANDING CARDS & MODALS
   ========================================================================== */
function renderLandingCards() {
  const grid = document.getElementById('landing-cards-grid');
  grid.innerHTML = '';
  ['gallery', 'solar', 'tinkercad', 'interaction'].forEach((id) => {
    const m = STATIONS_META[id];
    const card = document.createElement('article');
    card.className = 'station-card';
    card.innerHTML = `
      <div class="station-card-preview">
        <img src="${m.previewImage}" alt="${m.name} preview" />
        <span class="station-number-badge">STATION ${m.number}</span>
      </div>
      <div class="station-card-body">
        <h3 class="station-card-title">${m.name}</h3>
        <p class="station-card-desc">${m.description}</p>
        <div class="skill-tags">
          ${m.skills.slice(0, 5).map((s) => `<span class="skill-tag">${s}</span>`).join('')}
        </div>
      </div>
      <div class="station-card-footer">
        <button class="btn btn-primary" data-enter-station="${m.id}">Enter Station ${m.number}</button>
      </div>
    `;
    card.querySelector('[data-enter-station]').addEventListener('click', () => enterExhibition(m.id));
    grid.appendChild(card);
  });
}

function openModal(title, htmlContent) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = htmlContent;
  document.getElementById('app-modal').classList.remove('hidden');
}

function openHowToUseModal() {
  openModal(
    'How to Use the Interactive VR Learning Exhibition',
    `
    <div class="skills-matrix">
      <div class="matrix-card">
        <h4>Desktop & Laptop</h4>
        <ul>
          <li>Walk around using <strong>W, A, S, D</strong> or <strong>Arrow Keys</strong>.</li>
          <li>Click and drag on the 3D scene to look around.</li>
          <li>Click glowing portals, artworks, planets, or buttons to interact.</li>
          <li>Press keys <strong>0–4</strong> to jump between the Hall and Stations 1–4.</li>
        </ul>
      </div>
      <div class="matrix-card">
        <h4>Mobile & Tablet</h4>
        <ul>
          <li>Tap <strong>Pad</strong> in the top bar for on-screen directional walking buttons.</li>
          <li>Swipe the 3D view to look around; tap 3D objects to interact.</li>
        </ul>
      </div>
      <div class="matrix-card">
        <h4>VR Headset (WebXR)</h4>
        <ul>
          <li>Click <strong>Enter VR</strong> when using a WebXR-capable headset browser.</li>
          <li>Use hand controller lasers + triggers, or aim the center <strong>Gaze Ring</strong> for 1.3 seconds to select.</li>
        </ul>
      </div>
      <div class="matrix-card">
        <h4>For Student Presenters</h4>
        <ul>
          <li>Switch to <strong>Present</strong> mode at any station for a 9-step speaking script.</li>
          <li>Use <strong>Highlight 3D Object</strong> to place a beacon on what you are explaining.</li>
          <li>Toggle <strong>Quick Explanation</strong> for busy visitors and check the <strong>Visitor FAQ</strong>.</li>
        </ul>
      </div>
    </div>
    `
  );
}

function openSkillsOverviewModal() {
  openModal(
    'Technical Skills Overview Across All 4 Stations',
    `
    <div class="skills-matrix">
      ${['gallery', 'solar', 'tinkercad', 'interaction']
        .map((id) => {
          const m = STATIONS_META[id];
          return `
          <div class="matrix-card">
            <h4>Station ${m.number}: ${m.name}</h4>
            <ul>${m.skills.map((s) => `<li>${s}</li>`).join('')}</ul>
          </div>`;
        })
        .join('')}
    </div>
    `
  );
}

function openStationCodeModal(stationId) {
  const m = STATIONS_META[stationId];
  if (!m) return;
  openModal(
    `Technical Code — ${m.name}`,
    m.skillsDetail
      .map(
        (sk) => `
      <div style="margin-bottom:16px;">
        <div class="code-label">${escapeHtml(sk.label)} (${escapeHtml(sk.codeLang)})</div>
        <pre class="code-block">${escapeHtml(sk.code)}</pre>
      </div>`
      )
      .join('')
  );
}

async function checkWebXRSupport() {
  const landingBtn = document.getElementById('btn-landing-vr');
  const hudBtn = document.getElementById('btn-hud-vr');
  let supported = false;
  if (navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
    try {
      supported = await navigator.xr.isSessionSupported('immersive-vr');
    } catch {
      supported = false;
    }
  }
  appState.vrSupported = supported;
  if (landingBtn) {
    landingBtn.textContent = supported ? 'Enter VR Mode' : 'VR Mode (Desktop Fallback)';
  }
  if (hudBtn) {
    hudBtn.textContent = supported ? 'Enter VR' : 'VR Info';
  }
}

function handleVRButton() {
  if (appState.vrSupported && sceneEl && sceneEl.enterVR) {
    if (!appState.inScene) enterExhibition('hall');
    sceneEl.enterVR().catch(() => showToast('Could not start WebXR session on this browser.'));
  } else {
    openModal(
      'WebXR VR Mode & Desktop Fallback',
      `
      <p>No active WebXR VR headset session was detected on this browser/device.</p>
      <p><strong>No problem!</strong> Every single station, 3D demonstration, Gaze Simulation Mode (in Station 4), Learning Panel, and Presentation Mode works completely on desktop and mobile browsers without a headset.</p>
      <p>To test full headset VR, open this local server URL in a WebXR-capable headset browser (e.g. Meta Quest Browser) or a desktop browser with a WebXR emulator extension.</p>
      `
    );
  }
}

/* ==========================================================================
   MOBILE D-PAD & KEYBOARD SHORTCUTS
   ========================================================================== */
function wireControls() {
  document.getElementById('btn-enter-hall').addEventListener('click', () => enterExhibition('hall'));
  document.getElementById('btn-explore-all').addEventListener('click', () => enterExhibition('gallery'));
  document.getElementById('btn-how-to-use').addEventListener('click', openHowToUseModal);
  document.getElementById('btn-skills-overview').addEventListener('click', openSkillsOverviewModal);
  document.getElementById('btn-landing-vr').addEventListener('click', handleVRButton);
  document.getElementById('btn-hud-vr').addEventListener('click', handleVRButton);

  document.getElementById('nav-home-btn').addEventListener('click', returnToLanding);
  document.getElementById('modal-close-btn').addEventListener('click', () => {
    document.getElementById('app-modal').classList.add('hidden');
  });
  document.getElementById('app-modal').addEventListener('click', (e) => {
    if (e.target.id === 'app-modal') e.target.classList.add('hidden');
  });

  document.querySelectorAll('.station-pill').forEach((pill) => {
    pill.addEventListener('click', () => enterStation(pill.dataset.station));
  });

  document.querySelectorAll('.mode-btn, .sidebar-tab').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
    appState.sidebarCollapsed = !appState.sidebarCollapsed;
    updateSidebarVisibility();
  });
  document.getElementById('btn-collapse-sidebar').addEventListener('click', () => {
    appState.sidebarCollapsed = true;
    updateSidebarVisibility();
  });
  document.getElementById('sidebar-open-fab').addEventListener('click', () => {
    appState.sidebarCollapsed = false;
    updateSidebarVisibility();
  });

  document.getElementById('btn-hud-dpad').addEventListener('click', () => {
    appState.dpadVisible = !appState.dpadVisible;
    updateDpadVisibility();
  });

  // Mobile D-pad continuous movement
  const dpadMap = {
    fwd: [1, 0],
    back: [-1, 0],
    left: [0, -1],
    right: [0, 1]
  };
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = dpadMap[btn.dataset.move];
    const startMove = (e) => {
      e.preventDefault();
      NAV_INPUT.forward = dir[0];
      NAV_INPUT.strafe = dir[1];
    };
    const stopMove = (e) => {
      e.preventDefault();
      NAV_INPUT.forward = 0;
      NAV_INPUT.strafe = 0;
    };
    btn.addEventListener('pointerdown', startMove);
    btn.addEventListener('pointerup', stopMove);
    btn.addEventListener('pointerleave', stopMove);
    btn.addEventListener('pointercancel', stopMove);
  });

  // Keyboard quick station jump (0-4)
  window.addEventListener('keydown', (e) => {
    if (!appState.inScene) return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === '0') enterStation('hall');
    if (e.key === '1') enterStation('gallery');
    if (e.key === '2') enterStation('solar');
    if (e.key === '3') enterStation('tinkercad');
    if (e.key === '4') enterStation('interaction');
  });
}

/* ==========================================================================
   BOOTSTRAP
   ========================================================================== */
function bootstrap() {
  registerNavigationComponents((stationId) => enterStation(stationId));
  registerAnimationComponents();
  registerInteractionComponents((evtName, targetId, detail) => {
    if (stationInstances.interaction) {
      stationInstances.interaction.onLabEvent(evtName, targetId, detail);
    }
  });

  renderLandingCards();
  createAFrameScene();
  wireControls();
  checkWebXRSupport();

  // Expose lightweight debug/test handle for automated verification
  window.EXHIBITION_APP = {
    enterExhibition,
    enterStation,
    setMode,
    returnToLanding,
    getState: () => ({
      ...appState,
      exploredSkills: Array.from(appState.exploredSkills),
      builtStations: Array.from(appState.builtStations)
    })
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
