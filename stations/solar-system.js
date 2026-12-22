/**
 * Station 2: Solar System Walk
 * Demonstrates A-Frame sphere primitives, axial rotation, orbital animation,
 * animation attributes, 3D scale, distance, colour properties, and JS control.
 */

import { ANIM_CLOCK } from '../components/animation.js';
import { createReturnPortal } from './exhibition-hall.js';

export const PLANETS_DATA = [
  {
    id: 'mercury',
    name: 'Mercury',
    color: '#9ca3af',
    radius: 0.24,
    realRatioRadius: 0.08,
    distance: 4.0,
    realRatioDist: 3.2,
    orbitSpeed: 28,
    spinSpeed: 12,
    diameterKm: '4,879 km',
    sunDistance: '57.9 million km (0.39 AU)',
    description: 'The smallest planet and closest world to the Sun, covered in craters.',
    fact: 'A single solar day on Mercury (sunrise to sunrise) lasts 176 Earth days!'
  },
  {
    id: 'venus',
    name: 'Venus',
    color: '#f59e0b',
    radius: 0.36,
    realRatioRadius: 0.19,
    distance: 5.8,
    realRatioDist: 5.0,
    orbitSpeed: 21,
    spinSpeed: -8,
    diameterKm: '12,104 km',
    sunDistance: '108.2 million km (0.72 AU)',
    description: 'Wrapped in thick carbon-dioxide clouds that trap extreme heat.',
    fact: 'Venus spins backward compared to almost every other planet—the Sun rises in the west.'
  },
  {
    id: 'earth',
    name: 'Earth',
    color: '#3b82f6',
    radius: 0.42,
    realRatioRadius: 0.2,
    distance: 7.8,
    realRatioDist: 6.8,
    orbitSpeed: 16,
    spinSpeed: 38,
    diameterKm: '12,742 km',
    sunDistance: '149.6 million km (1.00 AU)',
    description: 'Our home planet—the only known world with liquid surface oceans and life.',
    fact: 'Earth travels around the Sun at roughly 107,000 km/h while spinning at 1,670 km/h at the equator.'
  },
  {
    id: 'mars',
    name: 'Mars',
    color: '#ef4444',
    radius: 0.3,
    realRatioRadius: 0.11,
    distance: 9.8,
    realRatioDist: 9.5,
    orbitSpeed: 12,
    spinSpeed: 35,
    diameterKm: '6,779 km',
    sunDistance: '227.9 million km (1.52 AU)',
    description: 'The Red Planet, coloured by iron oxide dust and home to giant canyons.',
    fact: 'Mars hosts Olympus Mons, a volcano nearly three times taller than Mount Everest.'
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    color: '#d97706',
    radius: 0.95,
    realRatioRadius: 1.1,
    distance: 13.0,
    realRatioDist: 14.5,
    orbitSpeed: 7.5,
    spinSpeed: 65,
    diameterKm: '139,820 km',
    sunDistance: '778.5 million km (5.20 AU)',
    description: 'The largest planet in the solar system—a massive gas giant of hydrogen and helium.',
    fact: 'Jupiter spins so fast that one day lasts under 10 hours, creating its Great Red Spot storm.'
  },
  {
    id: 'saturn',
    name: 'Saturn',
    color: '#eab308',
    radius: 0.82,
    realRatioRadius: 0.92,
    distance: 16.5,
    realRatioDist: 19.0,
    orbitSpeed: 5.5,
    spinSpeed: 58,
    hasRings: true,
    diameterKm: '116,460 km',
    sunDistance: '1.43 billion km (9.58 AU)',
    description: 'Famous for its dazzling ring system made of billions of ice and rock particles.',
    fact: 'Saturn has a lower average density than liquid water!'
  },
  {
    id: 'uranus',
    name: 'Uranus',
    color: '#22d3ee',
    radius: 0.56,
    realRatioRadius: 0.42,
    distance: 19.8,
    realRatioDist: 23.0,
    orbitSpeed: 3.8,
    spinSpeed: 42,
    diameterKm: '50,724 km',
    sunDistance: '2.87 billion km (19.2 AU)',
    description: 'A cyan ice giant tinted by methane gas in its upper atmosphere.',
    fact: 'Uranus is tipped sideways at a 98-degree axial tilt, appearing to roll around the Sun.'
  },
  {
    id: 'neptune',
    name: 'Neptune',
    color: '#2563eb',
    radius: 0.54,
    realRatioRadius: 0.4,
    distance: 22.8,
    realRatioDist: 26.5,
    orbitSpeed: 2.8,
    spinSpeed: 44,
    diameterKm: '49,244 km',
    sunDistance: '4.50 billion km (30.1 AU)',
    description: 'The farthest major planet, swept by supersonic winds.',
    fact: 'Neptune takes 165 Earth years to complete just one orbit around the Sun!'
  }
];

export function createSolarSystemStation(rootEl, { onSkillExplored, onPanelUpdate }) {
  const state = {
    selectedPlanetId: 'earth',
    scaleMode: 'exhibition', // 'exhibition' | 'proportional'
    overrides: {} // planetId -> { scale, distance, spinSpeed, orbitSpeed }
  };

  const refs = {};

  function getPlanetState(p) {
    const ov = state.overrides[p.id] || {};
    const baseScale = state.scaleMode === 'proportional' ? p.realRatioRadius / p.radius : 1.0;
    const baseDist = state.scaleMode === 'proportional' ? p.realRatioDist : p.distance;
    return {
      scale: ov.scale ?? baseScale,
      distance: ov.distance ?? baseDist,
      spinSpeed: ov.spinSpeed ?? p.spinSpeed,
      orbitSpeed: ov.orbitSpeed ?? p.orbitSpeed
    };
  }

  function applyPlanetTransform(planetId) {
    const p = PLANETS_DATA.find((item) => item.id === planetId);
    const ref = refs[planetId];
    if (!p || !ref) return;
    const ps = getPlanetState(p);

    ref.planetWrap.setAttribute('position', `${ps.distance} 0 0`);
    ref.planetMesh.setAttribute('scale', `${ps.scale} ${ps.scale} ${ps.scale}`);
    ref.planetMesh.setAttribute('axial-spin', `speed: ${ps.spinSpeed}; solarControlled: true; active: true`);
    ref.orbitPivot.setAttribute('orbit-motion', `speed: ${ps.orbitSpeed}; active: true`);
    ref.orbitRing.setAttribute('radius-inner', String(Math.max(1.5, ps.distance - 0.04)));
    ref.orbitRing.setAttribute('radius-outer', String(Math.max(1.58, ps.distance + 0.04)));
  }

  function applyScaleMode(mode) {
    state.scaleMode = mode;
    state.overrides = {};
    PLANETS_DATA.forEach((p) => applyPlanetTransform(p.id));
    if (refs.sun) {
      const sScale = mode === 'proportional' ? 1.45 : 1.0;
      refs.sun.setAttribute('scale', `${sScale} ${sScale} ${sScale}`);
    }
    onSkillExplored('sol-scale');
  }

  function resetAll() {
    ANIM_CLOCK.solarPaused = false;
    ANIM_CLOCK.solarSpeed = 1.0;
    state.scaleMode = 'exhibition';
    state.overrides = {};
    PLANETS_DATA.forEach((p, idx) => {
      if (refs[p.id]) {
        refs[p.id].orbitPivot.object3D.rotation.y = (idx * 0.72) % (Math.PI * 2);
        applyPlanetTransform(p.id);
      }
    });
    if (refs.sun) refs.sun.setAttribute('scale', '1 1 1');
    onSkillExplored('sol-js');
  }

  function buildScene() {
    rootEl.innerHTML = '';

    // Dark space dome + starfield
    const spaceDome = document.createElement('a-sphere');
    spaceDome.setAttribute('radius', '45');
    spaceDome.setAttribute('material', 'color: #030712; side: back; shader: flat');
    rootEl.appendChild(spaceDome);

    // Subtle dark walkway grid disc at y=-2.2 so visitor feels grounded
    const walkDisc = document.createElement('a-circle');
    walkDisc.setAttribute('radius', '27');
    walkDisc.setAttribute('position', '0 -2.1 0');
    walkDisc.setAttribute('rotation', '-90 0 0');
    walkDisc.setAttribute('material', 'src: #tex-lab-grid; repeat: 18 18; opacity: 0.25; transparent: true');
    rootEl.appendChild(walkDisc);

    // 180 procedural 3D stars
    const starsGroup = document.createElement('a-entity');
    for (let i = 0; i < 180; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = (((i * 73) % 140) + 15) * (Math.PI / 180);
      const r = 36 + (i % 6);
      const star = document.createElement('a-sphere');
      star.setAttribute('radius', i % 5 === 0 ? '0.09' : '0.05');
      star.setAttribute(
        'position',
        `${(r * Math.sin(phi) * Math.cos(theta)).toFixed(2)} ${(r * Math.cos(phi) + 4).toFixed(2)} ${(r * Math.sin(phi) * Math.sin(theta)).toFixed(2)}`
      );
      star.setAttribute('material', `color: ${i % 4 === 0 ? '#bae6fd' : '#f8fafc'}; shader: flat`);
      starsGroup.appendChild(star);
    }
    rootEl.appendChild(starsGroup);

    // Central Sun (#solar-sun)
    const sunGroup = document.createElement('a-entity');
    sunGroup.setAttribute('position', '0 1.4 -4');

    const sun = document.createElement('a-sphere');
    sun.id = 'solar-sun';
    sun.setAttribute('radius', '2.1');
    sun.setAttribute('class', 'interactive');
    sun.setAttribute('material', 'color: #fbbf24; emissive: #f59e0b; emissiveIntensity: 0.95; shader: flat');
    sun.setAttribute('axial-spin', 'speed: 8; solarControlled: true; active: true');
    sun.addEventListener('click', () => {
      onSkillExplored('sol-colour');
      onSkillExplored('sol-sphere');
    });
    refs.sun = sun;
    sunGroup.appendChild(sun);

    const sunCorona = document.createElement('a-sphere');
    sunCorona.setAttribute('radius', '2.38');
    sunCorona.setAttribute('material', 'color: #f59e0b; opacity: 0.22; transparent: true; shader: flat');
    sunGroup.appendChild(sunCorona);

    const sunLight = document.createElement('a-light');
    sunLight.setAttribute('type', 'point');
    sunLight.setAttribute('color', '#fff7ed');
    sunLight.setAttribute('intensity', '1.9');
    sunLight.setAttribute('distance', '48');
    sunGroup.appendChild(sunLight);

    const sunLabel = document.createElement('a-text');
    sunLabel.setAttribute('value', 'THE SUN\nG-Type Star (Click any planet to inspect)');
    sunLabel.setAttribute('position', '0 2.9 0');
    sunLabel.setAttribute('align', 'center');
    sunLabel.setAttribute('width', '6.5');
    sunLabel.setAttribute('color', '#fde68a');
    sunGroup.appendChild(sunLabel);

    // Planets & Orbits around sunGroup
    PLANETS_DATA.forEach((p, idx) => {
      const orbitRing = document.createElement('a-ring');
      orbitRing.setAttribute('radius-inner', String(p.distance - 0.04));
      orbitRing.setAttribute('radius-outer', String(p.distance + 0.04));
      orbitRing.setAttribute('rotation', '-90 0 0');
      orbitRing.setAttribute('material', 'color: #38bdf8; opacity: 0.35; transparent: true; side: double; shader: flat');
      sunGroup.appendChild(orbitRing);

      const orbitPivot = document.createElement('a-entity');
      orbitPivot.id = `orbit-${p.id}`;
      orbitPivot.setAttribute('rotation', `0 ${idx * 42} 0`);
      orbitPivot.setAttribute('orbit-motion', `speed: ${p.orbitSpeed}; active: true`);

      const planetWrap = document.createElement('a-entity');
      planetWrap.id = `planet-wrap-${p.id}`;
      planetWrap.setAttribute('position', `${p.distance} 0 0`);

      const planetMesh = document.createElement('a-sphere');
      planetMesh.id = `planet-${p.id}`;
      planetMesh.setAttribute('radius', String(p.radius));
      planetMesh.setAttribute('segments-width', '24');
      planetMesh.setAttribute('segments-height', '16');
      planetMesh.setAttribute('class', 'interactive');
      planetMesh.setAttribute('interactive-hover', 'scaleBoost: 1.12');
      planetMesh.setAttribute('material', `color: ${p.color}; roughness: 0.7; metalness: 0.1`);
      planetMesh.setAttribute('axial-spin', `speed: ${p.spinSpeed}; solarControlled: true; active: true`);
      planetMesh.addEventListener('click', () => {
        state.selectedPlanetId = p.id;
        onSkillExplored('sol-sphere');
        onSkillExplored('sol-orbit');
        onSkillExplored('sol-rotation');
        if (onPanelUpdate) onPanelUpdate();
      });

      if (p.hasRings) {
        const satRing = document.createElement('a-ring');
        satRing.setAttribute('radius-inner', String(p.radius * 1.32));
        satRing.setAttribute('radius-outer', String(p.radius * 2.2));
        satRing.setAttribute('rotation', '-72 15 0');
        satRing.setAttribute('material', 'color: #fde68a; side: double; opacity: 0.82; transparent: true');
        planetMesh.appendChild(satRing);
      }

      const pLabel = document.createElement('a-text');
      pLabel.setAttribute('value', p.name.toUpperCase());
      pLabel.setAttribute('position', `0 ${p.radius + 0.55} 0`);
      pLabel.setAttribute('align', 'center');
      pLabel.setAttribute('width', '4.2');
      pLabel.setAttribute('color', '#f8fafc');
      pLabel.setAttribute('face-camera', '');
      planetWrap.appendChild(planetMesh);
      planetWrap.appendChild(pLabel);

      orbitPivot.appendChild(planetWrap);
      sunGroup.appendChild(orbitPivot);

      refs[p.id] = { orbitRing, orbitPivot, planetWrap, planetMesh };
    });

    rootEl.appendChild(sunGroup);
    rootEl.appendChild(createReturnPortal('0 -2.1 19', '0 180 0'));
  }

  function renderControls(container) {
    container.innerHTML = '';
    const sel = PLANETS_DATA.find((p) => p.id === state.selectedPlanetId) || PLANETS_DATA[2];
    const ps = getPlanetState(sel);

    // 1. Speed & Simulation Controls
    const simCard = document.createElement('div');
    simCard.className = 'panel-section';
    simCard.innerHTML = `
      <h4>Simulation Speed Controls <strong id="solar-speed-badge">${ANIM_CLOCK.solarPaused ? 'PAUSED' : ANIM_CLOCK.solarSpeed.toFixed(2) + 'x'}</strong></h4>
      <div class="btn-row">
        <button class="btn btn-sm ${ANIM_CLOCK.solarPaused ? 'btn-primary' : 'btn-secondary'}" id="sol-pause-btn">${ANIM_CLOCK.solarPaused ? 'Resume' : 'Pause'}</button>
        <button class="btn btn-sm btn-secondary" id="sol-slower-btn">Slower (-)</button>
        <button class="btn btn-sm btn-secondary" id="sol-faster-btn">Faster (+)</button>
        <button class="btn btn-sm btn-accent" id="sol-reset-btn">Reset</button>
      </div>
    `;
    container.appendChild(simCard);

    // 2. Real vs Simplified Scale Comparison
    const scaleCard = document.createElement('div');
    scaleCard.className = 'panel-section';
    scaleCard.innerHTML = `
      <h4>Real vs Simplified Exhibition Scale</h4>
      <div class="btn-row">
        <button class="btn btn-sm ${state.scaleMode === 'exhibition' ? 'btn-primary' : 'btn-secondary'}" id="sol-mode-exh">Exhibition Scale</button>
        <button class="btn btn-sm ${state.scaleMode === 'proportional' ? 'btn-primary' : 'btn-secondary'}" id="sol-mode-prop">Proportional Sizes</button>
      </div>
      <p class="panel-note">
        ${
          state.scaleMode === 'exhibition'
            ? '<strong>Exhibition Scale:</strong> Inner rocky planets are enlarged so visitors can clearly inspect Mercury, Venus, Earth, and Mars while walking.'
            : '<strong>Proportional Size Ratio:</strong> Shrinks rocky planets relative to gas giants (Jupiter & Saturn). True 1:1 space scale would place Neptune over 600m away!'
        }
      </p>
    `;
    container.appendChild(scaleCard);

    // 3. Planet Information & Custom Experiment Sliders
    const infoCard = document.createElement('div');
    infoCard.className = 'panel-section';
    infoCard.innerHTML = `
      <h4>Planet Inspector & Scale Lab</h4>
      <select class="ui-select" id="sol-planet-select">
        ${PLANETS_DATA.map((p) => `<option value="${p.id}" ${p.id === sel.id ? 'selected' : ''}>${p.name}</option>`).join('')}
      </select>
      <div class="metric-grid">
        <div class="metric-box"><span>Diameter</span><strong>${sel.diameterKm}</strong></div>
        <div class="metric-box"><span>Distance from Sun</span><strong>${sel.sunDistance}</strong></div>
      </div>
      <p class="panel-note">${sel.description}</p>
      <p class="panel-note" style="color:#fde68a;"><strong>Fact:</strong> ${sel.fact}</p>

      <div class="control-row">
        <div class="control-label"><span>Planet Scale</span><strong id="val-sol-scale">${ps.scale.toFixed(2)}x</strong></div>
        <input type="range" id="sl-sol-scale" min="0.3" max="2.5" step="0.05" value="${ps.scale}" />
      </div>
      <div class="control-row">
        <div class="control-label"><span>Orbital Distance</span><strong id="val-sol-dist">${ps.distance.toFixed(1)} m</strong></div>
        <input type="range" id="sl-sol-dist" min="3.2" max="26.5" step="0.2" value="${ps.distance}" />
      </div>
      <div class="control-row">
        <div class="control-label"><span>Axial Rotation Speed</span><strong id="val-sol-spin">${ps.spinSpeed.toFixed(0)}°/s</strong></div>
        <input type="range" id="sl-sol-spin" min="-90" max="120" step="2" value="${ps.spinSpeed}" />
      </div>
      <div class="control-row">
        <div class="control-label"><span>Orbital Speed</span><strong id="val-sol-orbit">${ps.orbitSpeed.toFixed(1)}°/s</strong></div>
        <input type="range" id="sl-sol-orbit" min="0" max="60" step="0.5" value="${ps.orbitSpeed}" />
      </div>
    `;
    container.appendChild(infoCard);

    // 4. Live Simplified A-Frame Code
    const codeCard = document.createElement('div');
    codeCard.className = 'panel-section';
    codeCard.innerHTML = `
      <h4>Live Code for ${sel.name}</h4>
      <pre class="code-block">&lt;a-entity id="orbit-${sel.id}" orbit-motion="speed: ${ps.orbitSpeed.toFixed(1)}"&gt;
  &lt;a-sphere id="planet-${sel.id}"
    position="${ps.distance.toFixed(1)} 0 0"
    radius="${sel.radius}"
    scale="${ps.scale.toFixed(2)} ${ps.scale.toFixed(2)} ${ps.scale.toFixed(2)}"
    color="${sel.color}"
    axial-spin="speed: ${ps.spinSpeed.toFixed(0)}"&gt;
  &lt;/a-sphere&gt;
&lt;/a-entity&gt;</pre>
    `;
    container.appendChild(codeCard);

    // Events
    simCard.querySelector('#sol-pause-btn').addEventListener('click', () => {
      ANIM_CLOCK.solarPaused = !ANIM_CLOCK.solarPaused;
      onSkillExplored('sol-anim-attr');
      onSkillExplored('sol-js');
      renderControls(container);
    });
    simCard.querySelector('#sol-slower-btn').addEventListener('click', () => {
      ANIM_CLOCK.solarPaused = false;
      ANIM_CLOCK.solarSpeed = Math.max(0.25, +(ANIM_CLOCK.solarSpeed * 0.5).toFixed(2));
      onSkillExplored('sol-js');
      renderControls(container);
    });
    simCard.querySelector('#sol-faster-btn').addEventListener('click', () => {
      ANIM_CLOCK.solarPaused = false;
      ANIM_CLOCK.solarSpeed = Math.min(4.0, +(ANIM_CLOCK.solarSpeed * 1.5).toFixed(2));
      onSkillExplored('sol-js');
      renderControls(container);
    });
    simCard.querySelector('#sol-reset-btn').addEventListener('click', () => {
      resetAll();
      renderControls(container);
    });

    scaleCard.querySelector('#sol-mode-exh').addEventListener('click', () => {
      applyScaleMode('exhibition');
      renderControls(container);
    });
    scaleCard.querySelector('#sol-mode-prop').addEventListener('click', () => {
      applyScaleMode('proportional');
      renderControls(container);
    });

    infoCard.querySelector('#sol-planet-select').addEventListener('change', (e) => {
      state.selectedPlanetId = e.target.value;
      renderControls(container);
    });

    const ensureOverride = () => {
      if (!state.overrides[sel.id]) state.overrides[sel.id] = { ...ps };
    };

    const bindSlider = (id, key, valId, fmt) => {
      infoCard.querySelector(id).addEventListener('input', (e) => {
        ensureOverride();
        const v = parseFloat(e.target.value);
        state.overrides[sel.id][key] = v;
        infoCard.querySelector(valId).textContent = fmt(v);
        applyPlanetTransform(sel.id);
        onSkillExplored(key === 'distance' ? 'sol-distance' : key === 'scale' ? 'sol-scale' : 'sol-anim-attr');
      });
    };

    bindSlider('#sl-sol-scale', 'scale', '#val-sol-scale', (v) => `${v.toFixed(2)}x`);
    bindSlider('#sl-sol-dist', 'distance', '#val-sol-dist', (v) => `${v.toFixed(1)} m`);
    bindSlider('#sl-sol-spin', 'spinSpeed', '#val-sol-spin', (v) => `${v.toFixed(0)}°/s`);
    bindSlider('#sl-sol-orbit', 'orbitSpeed', '#val-sol-orbit', (v) => `${v.toFixed(1)}°/s`);
  }

  return {
    id: 'solar',
    spawnPosition: '0 0 15.5',
    bounds: 24,
    build: buildScene,
    renderControls
  };
}
