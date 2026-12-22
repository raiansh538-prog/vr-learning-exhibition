/**
 * Station 4: Interaction Zone
 * Demonstrates A-Frame components, JavaScript event listeners, raycaster cursors,
 * gaze-based VR selection, dynamic colour/scale manipulation, and custom rule building.
 */

import { setGazeMode } from '../components/interaction.js';
import { createReturnPortal } from './exhibition-hall.js';

export function createInteractionStation(rootEl, { onSkillExplored, onPanelUpdate }) {
  const state = {
    gazeSimEnabled: false,
    eventLogs: ['Lab ready — hover, click, or gaze at any 3D pod!'],
    builder: {
      primitive: 'box',
      color: '#06b6d4',
      eventType: 'click',
      action: 'cycle-color'
    }
  };

  let customMountEl = null;
  let eventDisplayEl = null;
  let logListContainer = null;

  function pushEventLog(eventName, targetId, detail) {
    const line = `[${eventName}] #${targetId} → ${detail}`;
    state.eventLogs.unshift(line);
    if (state.eventLogs.length > 7) state.eventLogs.pop();

    if (eventDisplayEl) {
      eventDisplayEl.setAttribute('value', `LAST EVENT: ${eventName.toUpperCase()}\n#${targetId}\n${detail}`);
    }
    if (logListContainer) {
      logListContainer.innerHTML = state.eventLogs
        .map((item) => `<div style="padding:3px 0; border-bottom:1px solid rgba(148,163,184,0.12);">${item}</div>`)
        .join('');
    }

    if (eventName === 'click') onSkillExplored('int-events');
    if (eventName === 'gazeenter' || eventName === 'gazeleave') onSkillExplored('int-cursor-gaze');
  }

  function spawnCustomObject() {
    if (!customMountEl) return;
    customMountEl.innerHTML = '';

    const b = state.builder;
    const obj = document.createElement('a-entity');
    obj.id = 'int-custom-object';
    obj.setAttribute('geometry', { primitive: b.primitive });
    obj.setAttribute('position', '0 1.45 0');
    obj.setAttribute('scale', '0.8 0.8 0.8');
    obj.setAttribute('material', `color: ${b.color}; emissive: ${b.color}; emissiveIntensity: 0.25; roughness: 0.35`);
    obj.setAttribute('class', 'interactive');
    obj.setAttribute('interactive-hover', 'scaleBoost: 1.08');
    obj.setAttribute('interactive-lab-object', {
      eventType: b.eventType,
      action: b.action,
      label: 'Custom Object'
    });
    customMountEl.appendChild(obj);

    if (b.eventType === 'gaze' && !state.gazeSimEnabled) {
      state.gazeSimEnabled = true;
      setGazeMode(true);
    }

    pushEventLog('spawn', 'int-custom-object', `${b.primitive} (${b.eventType} → ${b.action})`);
    onSkillExplored('int-builder');
    onSkillExplored('int-component');
  }

  function buildScene() {
    rootEl.innerHTML = '';

    // Futuristic Laboratory Floor & Enclosure
    const floor = document.createElement('a-plane');
    floor.setAttribute('width', '22');
    floor.setAttribute('height', '18');
    floor.setAttribute('rotation', '-90 0 0');
    floor.setAttribute('material', 'src: #tex-lab-grid; repeat: 14 12; roughness: 0.55');
    rootEl.appendChild(floor);

    const backWall = document.createElement('a-plane');
    backWall.setAttribute('width', '22');
    backWall.setAttribute('height', '7');
    backWall.setAttribute('position', '0 3.5 -8.5');
    backWall.setAttribute('material', 'color: #090e1c; roughness: 0.88');
    rootEl.appendChild(backWall);

    const labBanner = document.createElement('a-text');
    labBanner.setAttribute('value', 'STATION 4: INTERACTION ZONE\nJavaScript Events  |  A-Frame Components  |  Mouse, Gaze & VR Input');
    labBanner.setAttribute('position', '0 5.1 -8.3');
    labBanner.setAttribute('align', 'center');
    labBanner.setAttribute('width', '10.5');
    labBanner.setAttribute('color', '#c4b5fd');
    rootEl.appendChild(labBanner);

    // Floating decorative cyber cubes
    [
      { pos: '-6.5 3.6 -5.5', col: '#3b82f6', phase: 0 },
      { pos: '6.5 3.8 -5.5', col: '#06b6d4', phase: 1.5 },
      { pos: '0 4.2 -6.2', col: '#8b5cf6', phase: 3.1 }
    ].forEach((fc) => {
      const box = document.createElement('a-box');
      box.setAttribute('width', '0.45');
      box.setAttribute('height', '0.45');
      box.setAttribute('depth', '0.45');
      box.setAttribute('position', fc.pos);
      box.setAttribute('material', `color: ${fc.col}; emissive: ${fc.col}; emissiveIntensity: 0.45; wireframe: true`);
      box.setAttribute('axial-spin', 'speed: 35');
      box.setAttribute('float-bob', `amplitude: 0.18; speed: 1.4; phase: ${fc.phase}`);
      rootEl.appendChild(box);
    });

    // POD A: Click to Change Colour (#int-color-cube)
    const podA = document.createElement('a-entity');
    podA.setAttribute('position', '-5.2 0 -3.2');
    const pedA = document.createElement('a-cylinder');
    pedA.setAttribute('radius', '1.05');
    pedA.setAttribute('height', '0.7');
    pedA.setAttribute('position', '0 0.35 0');
    pedA.setAttribute('material', 'color: #111827; emissive: #3b82f6; emissiveIntensity: 0.2');
    podA.appendChild(pedA);

    const colorCube = document.createElement('a-box');
    colorCube.id = 'int-color-cube';
    colorCube.setAttribute('width', '0.95');
    colorCube.setAttribute('height', '0.95');
    colorCube.setAttribute('depth', '0.95');
    colorCube.setAttribute('position', '0 1.45 0');
    colorCube.setAttribute('class', 'interactive');
    colorCube.setAttribute('interactive-hover', 'scaleBoost: 1.08');
    colorCube.setAttribute('interactive-lab-object', 'eventType: click; action: cycle-color; label: Colour Cube');
    colorCube.setAttribute('axial-spin', 'speed: 20');
    colorCube.setAttribute('material', 'color: #3b82f6; emissive: #1d4ed8; emissiveIntensity: 0.25');
    colorCube.addEventListener('click', () => onSkillExplored('int-color-scale'));
    podA.appendChild(colorCube);

    const lblA = document.createElement('a-text');
    lblA.setAttribute('value', 'CLICK: CHANGE COLOUR\n(#int-color-cube)');
    lblA.setAttribute('position', '0 2.75 0');
    lblA.setAttribute('align', 'center');
    lblA.setAttribute('width', '4.4');
    lblA.setAttribute('color', '#93c5fd');
    podA.appendChild(lblA);
    rootEl.appendChild(podA);

    // POD B: Click to Resize Sphere (#int-resize-sphere + Grow/Shrink buttons)
    const podB = document.createElement('a-entity');
    podB.setAttribute('position', '-1.7 0 -3.6');
    const pedB = document.createElement('a-cylinder');
    pedB.setAttribute('radius', '1.15');
    pedB.setAttribute('height', '0.7');
    pedB.setAttribute('position', '0 0.35 0');
    pedB.setAttribute('material', 'color: #111827; emissive: #06b6d4; emissiveIntensity: 0.2');
    podB.appendChild(pedB);

    const resizeSphere = document.createElement('a-sphere');
    resizeSphere.id = 'int-resize-sphere';
    resizeSphere.setAttribute('radius', '0.52');
    resizeSphere.setAttribute('position', '0 1.55 0');
    resizeSphere.setAttribute('scale', '1 1 1');
    resizeSphere.setAttribute('class', 'interactive');
    resizeSphere.setAttribute('interactive-lab-object', 'eventType: click; action: grow; label: Resize Sphere');
    resizeSphere.setAttribute('material', 'color: #06b6d4; emissive: #0891b2; emissiveIntensity: 0.25');
    resizeSphere.addEventListener('click', () => onSkillExplored('int-color-scale'));
    podB.appendChild(resizeSphere);

    const growBtn = document.createElement('a-box');
    growBtn.id = 'int-btn-grow';
    growBtn.setAttribute('width', '0.68');
    growBtn.setAttribute('height', '0.36');
    growBtn.setAttribute('depth', '0.25');
    growBtn.setAttribute('position', '-0.46 0.88 0.95');
    growBtn.setAttribute('class', 'interactive');
    growBtn.setAttribute('interactive-hover', 'scaleBoost: 1.08');
    growBtn.setAttribute('interactive-lab-object', 'eventType: click; action: grow; targetSelector: #int-resize-sphere; label: Grow Button');
    growBtn.setAttribute('material', 'color: #10b981; emissive: #059669; emissiveIntensity: 0.35');
    const growTxt = document.createElement('a-text');
    growTxt.setAttribute('value', '+ GROW');
    growTxt.setAttribute('position', '0 0 0.14');
    growTxt.setAttribute('align', 'center');
    growTxt.setAttribute('width', '2.5');
    growTxt.setAttribute('color', '#ffffff');
    growBtn.appendChild(growTxt);
    podB.appendChild(growBtn);

    const shrinkBtn = document.createElement('a-box');
    shrinkBtn.id = 'int-btn-shrink';
    shrinkBtn.setAttribute('width', '0.68');
    shrinkBtn.setAttribute('height', '0.36');
    shrinkBtn.setAttribute('depth', '0.25');
    shrinkBtn.setAttribute('position', '0.46 0.88 0.95');
    shrinkBtn.setAttribute('class', 'interactive');
    shrinkBtn.setAttribute('interactive-hover', 'scaleBoost: 1.08');
    shrinkBtn.setAttribute('interactive-lab-object', 'eventType: click; action: shrink; targetSelector: #int-resize-sphere; label: Shrink Button');
    shrinkBtn.setAttribute('material', 'color: #ef4444; emissive: #b91c1c; emissiveIntensity: 0.35');
    const shrinkTxt = document.createElement('a-text');
    shrinkTxt.setAttribute('value', '- SHRINK');
    shrinkTxt.setAttribute('position', '0 0 0.14');
    shrinkTxt.setAttribute('align', 'center');
    shrinkTxt.setAttribute('width', '2.5');
    shrinkTxt.setAttribute('color', '#ffffff');
    shrinkBtn.appendChild(shrinkTxt);
    podB.appendChild(shrinkBtn);

    const lblB = document.createElement('a-text');
    lblB.setAttribute('value', 'DYNAMIC RESIZING\nClick + GROW or - SHRINK');
    lblB.setAttribute('position', '0 2.75 0');
    lblB.setAttribute('align', 'center');
    lblB.setAttribute('width', '4.4');
    lblB.setAttribute('color', '#67e8f9');
    podB.appendChild(lblB);
    rootEl.appendChild(podB);

    // POD C: Event Monitor & Gaze Target (#int-event-box & #int-gaze-target)
    const podC = document.createElement('a-entity');
    podC.setAttribute('position', '1.8 0 -3.6');
    const pedC = document.createElement('a-cylinder');
    pedC.setAttribute('radius', '1.15');
    pedC.setAttribute('height', '0.7');
    pedC.setAttribute('position', '0 0.35 0');
    pedC.setAttribute('material', 'color: #111827; emissive: #f59e0b; emissiveIntensity: 0.2');
    podC.appendChild(pedC);

    const gazeTarget = document.createElement('a-torus');
    gazeTarget.id = 'int-gaze-target';
    gazeTarget.setAttribute('radius', '0.52');
    gazeTarget.setAttribute('radius-tubular', '0.14');
    gazeTarget.setAttribute('position', '0 1.52 0');
    gazeTarget.setAttribute('class', 'interactive');
    gazeTarget.setAttribute('interactive-hover', 'scaleBoost: 1.1');
    gazeTarget.setAttribute('interactive-lab-object', 'eventType: click; action: toggle-spin; label: Gaze & Event Torus');
    gazeTarget.setAttribute('material', 'color: #f59e0b; emissive: #d97706; emissiveIntensity: 0.3');
    podC.appendChild(gazeTarget);

    // Floating event info panel
    const panelBg = document.createElement('a-plane');
    panelBg.id = 'int-event-box';
    panelBg.setAttribute('width', '2.35');
    panelBg.setAttribute('height', '1.05');
    panelBg.setAttribute('position', '0 2.95 0');
    panelBg.setAttribute('material', 'color: #09101f; opacity: 0.92; side: double');
    podC.appendChild(panelBg);

    eventDisplayEl = document.createElement('a-text');
    eventDisplayEl.setAttribute('value', 'EVENT MONITOR\nHover, Click, or Gaze\nat any 3D pod');
    eventDisplayEl.setAttribute('position', '0 2.95 0.03');
    eventDisplayEl.setAttribute('align', 'center');
    eventDisplayEl.setAttribute('width', '3.7');
    eventDisplayEl.setAttribute('color', '#fde68a');
    podC.appendChild(eventDisplayEl);
    rootEl.appendChild(podC);

    // POD D: Build Your Own Interaction Sandbox (#int-custom-pad)
    const podD = document.createElement('a-entity');
    podD.id = 'int-custom-pad';
    podD.setAttribute('position', '5.3 0 -3.2');
    const pedD = document.createElement('a-cylinder');
    pedD.setAttribute('radius', '1.15');
    pedD.setAttribute('height', '0.7');
    pedD.setAttribute('position', '0 0.35 0');
    pedD.setAttribute('material', 'color: #111827; emissive: #8b5cf6; emissiveIntensity: 0.25');
    podD.appendChild(pedD);

    customMountEl = document.createElement('a-entity');
    podD.appendChild(customMountEl);

    const lblD = document.createElement('a-text');
    lblD.setAttribute('value', 'CUSTOM INTERACTION PAD\nBuilt from Your JS Rules');
    lblD.setAttribute('position', '0 2.75 0');
    lblD.setAttribute('align', 'center');
    lblD.setAttribute('width', '4.4');
    lblD.setAttribute('color', '#ddd6fe');
    podD.appendChild(lblD);

    rootEl.appendChild(podD);
    spawnCustomObject();
    rootEl.appendChild(createReturnPortal('0 0 6.8', '0 180 0'));
  }

  function getGeneratedJSCode() {
    const b = state.builder;
    const evt = b.eventType === 'gaze' ? 'click /* triggered after 1.3s gaze fuse */' : `'${b.eventType}'`;
    const actionBody =
      b.action === 'cycle-color'
        ? `el.setAttribute('material', 'color', nextColor());`
        : b.action === 'grow'
          ? `const s = el.getAttribute('scale');\n  el.setAttribute('scale', { x: s.x + 0.2, y: s.y + 0.2, z: s.z + 0.2 });`
          : b.action === 'shrink'
            ? `const s = el.getAttribute('scale');\n  el.setAttribute('scale', { x: Math.max(0.4, s.x - 0.2), y: Math.max(0.4, s.y - 0.2), z: Math.max(0.4, s.z - 0.2) });`
            : b.action === 'toggle-spin'
              ? `isSpinning = !isSpinning;\n  el.setAttribute('axial-spin', { speed: 75, active: isSpinning });`
              : `el.object3D.position.y = el.object3D.position.y > 1.65 ? 1.45 : 2.0;`;

    return `// Spawned Entity: <a-${b.primitive} color="${b.color}" class="interactive">
const el = document.querySelector('#int-custom-object');
el.addEventListener(${evt}, () => {
  ${actionBody}
});`;
  }

  function renderControls(container) {
    container.innerHTML = '';

    // 1. Input & Gaze Mode Comparison + Toggle
    const gazeCard = document.createElement('div');
    gazeCard.className = 'panel-section';
    gazeCard.innerHTML = `
      <h4>Input Modes & Gaze Selection</h4>
      <div class="btn-row">
        <button class="btn btn-sm ${state.gazeSimEnabled ? 'btn-primary' : 'btn-secondary'}" id="int-gaze-toggle">
          ${state.gazeSimEnabled ? 'Gaze Mode: ON (1.3s Fuse Ring)' : 'Enable Gaze Simulation Mode'}
        </button>
      </div>
      <p class="panel-note">
        <strong>Mouse:</strong> Point & click instantly.<br/>
        <strong>Gaze (VR / Sim):</strong> Aim center reticle for 1.3s—progress ring fills and triggers click.<br/>
        <strong>VR Controller:</strong> Point hand laser & press trigger.
      </p>
    `;
    container.appendChild(gazeCard);

    // 2. Build Your Own Interaction + JS Code Explorer
    const b = state.builder;
    const builderCard = document.createElement('div');
    builderCard.className = 'panel-section';
    builderCard.innerHTML = `
      <h4>Build Your Own Interaction</h4>
      <div class="metric-grid">
        <div class="control-row">
          <label class="control-label"><span>Object Type</span></label>
          <select class="ui-select" id="bld-prim">
            <option value="box" ${b.primitive === 'box' ? 'selected' : ''}>Cube</option>
            <option value="sphere" ${b.primitive === 'sphere' ? 'selected' : ''}>Sphere</option>
            <option value="cylinder" ${b.primitive === 'cylinder' ? 'selected' : ''}>Cylinder</option>
            <option value="octahedron" ${b.primitive === 'octahedron' ? 'selected' : ''}>Octahedron</option>
            <option value="torus" ${b.primitive === 'torus' ? 'selected' : ''}>Torus</option>
          </select>
        </div>
        <div class="control-row">
          <label class="control-label"><span>Object Colour</span></label>
          <select class="ui-select" id="bld-col">
            <option value="#06b6d4" ${b.color === '#06b6d4' ? 'selected' : ''}>Cyan</option>
            <option value="#3b82f6" ${b.color === '#3b82f6' ? 'selected' : ''}>Electric Blue</option>
            <option value="#8b5cf6" ${b.color === '#8b5cf6' ? 'selected' : ''}>Purple</option>
            <option value="#10b981" ${b.color === '#10b981' ? 'selected' : ''}>Emerald</option>
            <option value="#f59e0b" ${b.color === '#f59e0b' ? 'selected' : ''}>Amber</option>
          </select>
        </div>
        <div class="control-row">
          <label class="control-label"><span>Interaction Event</span></label>
          <select class="ui-select" id="bld-evt">
            <option value="click" ${b.eventType === 'click' ? 'selected' : ''}>Click</option>
            <option value="mouseenter" ${b.eventType === 'mouseenter' ? 'selected' : ''}>Hover (Mouse Enter)</option>
            <option value="gaze" ${b.eventType === 'gaze' ? 'selected' : ''}>Gaze (1.3s Dwell)</option>
          </select>
        </div>
        <div class="control-row">
          <label class="control-label"><span>Resulting Action</span></label>
          <select class="ui-select" id="bld-act">
            <option value="cycle-color" ${b.action === 'cycle-color' ? 'selected' : ''}>Change Colour</option>
            <option value="grow" ${b.action === 'grow' ? 'selected' : ''}>Increase Size</option>
            <option value="shrink" ${b.action === 'shrink' ? 'selected' : ''}>Decrease Size</option>
            <option value="toggle-spin" ${b.action === 'toggle-spin' ? 'selected' : ''}>Toggle Spin</option>
            <option value="pulse-jump" ${b.action === 'pulse-jump' ? 'selected' : ''}>Levitate / Drop</option>
          </select>
        </div>
      </div>
      <button class="btn btn-sm btn-primary" id="bld-apply-btn">Apply to Custom 3D Pad</button>
      <div class="code-label">JavaScript Code Explorer (Live Generated)</div>
      <pre class="code-block" id="bld-code-out"></pre>
    `;
    builderCard.querySelector('#bld-code-out').textContent = getGeneratedJSCode();
    container.appendChild(builderCard);

    // 3. Live Event Listener Stream
    const logCard = document.createElement('div');
    logCard.className = 'panel-section';
    logCard.innerHTML = `
      <h4>Live Event Log</h4>
      <div id="int-event-log-list" style="font-family:var(--font-mono); font-size:0.74rem; color:#cbd5e1; max-height:140px; overflow-y:auto;">
        ${state.eventLogs.map((item) => `<div style="padding:3px 0; border-bottom:1px solid rgba(148,163,184,0.12);">${item}</div>`).join('')}
      </div>
    `;
    logListContainer = logCard.querySelector('#int-event-log-list');
    container.appendChild(logCard);

    // Wire events
    gazeCard.querySelector('#int-gaze-toggle').addEventListener('click', () => {
      state.gazeSimEnabled = !state.gazeSimEnabled;
      setGazeMode(state.gazeSimEnabled);
      onSkillExplored('int-cursor-gaze');
      renderControls(container);
    });

    const syncBuilder = () => {
      state.builder.primitive = builderCard.querySelector('#bld-prim').value;
      state.builder.color = builderCard.querySelector('#bld-col').value;
      state.builder.eventType = builderCard.querySelector('#bld-evt').value;
      state.builder.action = builderCard.querySelector('#bld-act').value;
      builderCard.querySelector('#bld-code-out').textContent = getGeneratedJSCode();
    };

    ['#bld-prim', '#bld-col', '#bld-evt', '#bld-act'].forEach((id) => {
      builderCard.querySelector(id).addEventListener('change', syncBuilder);
    });

    builderCard.querySelector('#bld-apply-btn').addEventListener('click', () => {
      syncBuilder();
      spawnCustomObject();
      renderControls(container);
    });
  }

  return {
    id: 'interaction',
    spawnPosition: '0 0 4.2',
    bounds: 9.5,
    build: buildScene,
    renderControls,
    onLabEvent: pushEventLog
  };
}
