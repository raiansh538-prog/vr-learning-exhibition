/**
 * Station 3: From Tinkercad to VR
 * Demonstrates 3D model viewing, primitive shape combination, real GLB/GLTF importing,
 * and polygon/file-size optimization comparisons.
 */

import { createReturnPortal } from './exhibition-hall.js';

export const EXAMPLE_MODELS = [
  {
    id: 'modern-house',
    asset: '#model-modern-house',
    name: 'Small Modern House',
    file: 'modern-house.glb',
    sizeKb: '11.9 KB',
    desc: 'Two-level residential design built with concrete foundation, walls, roof slabs, door, and cyan windows.'
  },
  {
    id: 'spaceship',
    asset: '#model-spaceship',
    name: 'Orbital Spaceship',
    file: 'spaceship.glb',
    sizeKb: '31.2 KB',
    desc: 'Aerodynamic fuselage, nose cone, swept wings, twin engine pods, and emissive ion thrusters.'
  },
  {
    id: 'monument',
    asset: '#model-monument',
    name: 'Civic Monument',
    file: 'monument.glb',
    sizeKb: '15.7 KB',
    desc: 'Stepped marble pedestal, four-sided obelisk column, golden pyramidion, and corner bollards.'
  },
  {
    id: 'arch-pavilion',
    asset: '#model-arch-pavilion',
    name: 'Architectural Pavilion',
    file: 'arch-pavilion.glb',
    sizeKb: '33.9 KB',
    desc: 'Circular granite terrace, six colonnade pillars, ring entablature, and translucent cyan dome.'
  }
];

const SHAPE_PRESETS = {
  house: [
    { type: 'box', name: 'Main Structure', pos: [0, 0.55, 0], rotY: 0, scale: [1.4, 1.0, 1.1], color: '#e2e8f0' },
    { type: 'cone', name: 'Pitched Roof', pos: [0, 1.38, 0], rotY: 45, scale: [1.15, 0.72, 1.15], color: '#1e3a8a', segmentsRadial: 4 },
    { type: 'box', name: 'Front Door', pos: [-0.28, 0.35, 0.56], rotY: 0, scale: [0.32, 0.65, 0.06], color: '#b45309' },
    { type: 'box', name: 'Window', pos: [0.32, 0.6, 0.56], rotY: 0, scale: [0.42, 0.34, 0.06], color: '#06b6d4' }
  ],
  spaceship: [
    { type: 'cylinder', name: 'Central Body', pos: [0, 0.9, 0], rotY: 0, scale: [0.42, 1.35, 0.42], color: '#cbd5e1' },
    { type: 'cone', name: 'Nose Cone', pos: [0, 1.85, 0], rotY: 0, scale: [0.44, 0.6, 0.44], color: '#3b82f6' },
    { type: 'box', name: 'Wings', pos: [0, 0.75, 0], rotY: 0, scale: [1.9, 0.08, 0.46], color: '#1d4ed8' },
    { type: 'sphere', name: 'Left Engine', pos: [-0.68, 0.55, 0], rotY: 0, scale: [0.18, 0.25, 0.18], color: '#06b6d4' },
    { type: 'sphere', name: 'Right Engine', pos: [0.68, 0.55, 0], rotY: 0, scale: [0.18, 0.25, 0.18], color: '#06b6d4' }
  ]
};

function countModelStats(object3D) {
  let triangles = 0;
  const parts = [];
  object3D.traverse((node) => {
    if (node.isMesh) {
      if (node.name && !parts.includes(node.name)) parts.push(node.name);
      const geom = node.geometry;
      if (geom) {
        if (geom.index) {
          triangles += geom.index.count / 3;
        } else if (geom.attributes && geom.attributes.position) {
          triangles += geom.attributes.position.count / 3;
        }
      }
    }
  });
  return { triangles: Math.round(triangles), parts };
}

export function createTinkercadStation(rootEl, { onSkillExplored, onPanelUpdate }) {
  const state = {
    activeTab: 'viewer', // 'viewer' | 'builder' | 'importer' | 'optimize'
    selectedModelId: 'modern-house',
    viewerRotY: 25,
    viewerRotX: 0,
    viewerZoom: 1.0,
    viewerSpin: false,
    viewerParts: [],
    viewerTris: 0,
    // Shape combination builder
    shapes: JSON.parse(JSON.stringify(SHAPE_PRESETS.house)),
    selectedShapeIdx: 0,
    // Uploaded GLB/GLTF state
    uploadStatus: 'idle', // 'idle' | 'loading' | 'loaded' | 'error'
    uploadMessage: 'Select a .glb or .gltf file from your device (for example, exported from Tinkercad or assets/models/sample-robot.gltf).',
    uploadFileName: '',
    uploadUrl: '',
    uploadTris: 0,
    uploadTransform: { x: 0, y: 0.78, z: 0, rotY: 0, scale: 1.0 },
    // Optimization metrics
    lowPolyTris: 192,
    highPolyTris: 12288
  };

  let viewerModelEl = null;
  let workbenchGroupEl = null;
  let uploadedModelEl = null;
  let viewerLabelEl = null;

  function syncViewerTransform() {
    if (!viewerModelEl) return;
    viewerModelEl.setAttribute('rotation', `${state.viewerRotX} ${state.viewerRotY} 0`);
    viewerModelEl.setAttribute('scale', `${state.viewerZoom} ${state.viewerZoom} ${state.viewerZoom}`);
    viewerModelEl.setAttribute('axial-spin', `speed: 24; active: ${state.viewerSpin}`);
  }

  function loadExampleModel(modelId) {
    state.selectedModelId = modelId;
    const spec = EXAMPLE_MODELS.find((m) => m.id === modelId) || EXAMPLE_MODELS[0];
    if (viewerModelEl) {
      viewerModelEl.removeAttribute('gltf-model');
      viewerModelEl.setAttribute('gltf-model', spec.asset);
    }
    if (viewerLabelEl) {
      viewerLabelEl.setAttribute('value', `3D MODEL VIEWER\n${spec.name} (${spec.file})`);
    }
    onSkillExplored('tink-modelling');
    onSkillExplored('tink-formats');
  }

  function rebuildWorkbench() {
    if (!workbenchGroupEl) return;
    workbenchGroupEl.innerHTML = '';

    state.shapes.forEach((sh, idx) => {
      const el = document.createElement('a-entity');
      const geom = { primitive: sh.type };
      if (sh.type === 'cone') {
        geom.radiusBottom = 0.5;
        geom.radiusTop = 0;
        geom.height = 1;
        if (sh.segmentsRadial) geom.segmentsRadial = sh.segmentsRadial;
      } else if (sh.type === 'torus') {
        geom.radius = 0.42;
        geom.radiusTubular = 0.12;
      } else if (sh.type === 'sphere') {
        geom.radius = 0.5;
      } else if (sh.type === 'cylinder') {
        geom.radius = 0.5;
        geom.height = 1;
      } else {
        geom.width = 1;
        geom.height = 1;
        geom.depth = 1;
      }

      el.setAttribute('geometry', geom);
      el.setAttribute('position', `${sh.pos[0]} ${sh.pos[1]} ${sh.pos[2]}`);
      el.setAttribute('rotation', `0 ${sh.rotY} 0`);
      el.setAttribute('scale', `${sh.scale[0]} ${sh.scale[1]} ${sh.scale[2]}`);
      const isSelected = idx === state.selectedShapeIdx;
      el.setAttribute(
        'material',
        `color: ${sh.color}; emissive: ${isSelected ? '#06b6d4' : '#000000'}; emissiveIntensity: ${isSelected ? 0.35 : 0}; roughness: 0.55`
      );
      el.setAttribute('class', 'interactive');
      el.addEventListener('click', () => {
        state.selectedShapeIdx = idx;
        rebuildWorkbench();
        if (onPanelUpdate) onPanelUpdate();
      });
      workbenchGroupEl.appendChild(el);
    });
  }

  function buildScene() {
    rootEl.innerHTML = '';

    // Studio floor & backdrop
    const floor = document.createElement('a-plane');
    floor.setAttribute('width', '22');
    floor.setAttribute('height', '18');
    floor.setAttribute('rotation', '-90 0 0');
    floor.setAttribute('material', 'src: #tex-lab-grid; repeat: 14 12; roughness: 0.7');
    rootEl.appendChild(floor);

    const wall = document.createElement('a-plane');
    wall.setAttribute('width', '22');
    wall.setAttribute('height', '7');
    wall.setAttribute('position', '0 3.5 -8.5');
    wall.setAttribute('material', 'color: #0b1324; roughness: 0.9');
    rootEl.appendChild(wall);

    // Illustrated Pipeline Banner on Back Wall
    const banner = document.createElement('a-text');
    banner.setAttribute(
      'value',
      'FROM TINKERCAD TO VR PIPELINE\nDesign in Tinkercad  →  Export as GLB/GLTF  →  Load into A-Frame  →  Position in 3D  →  Explore in VR'
    );
    banner.setAttribute('position', '0 5.1 -8.35');
    banner.setAttribute('align', 'center');
    banner.setAttribute('width', '12.5');
    banner.setAttribute('color', '#34d399');
    rootEl.appendChild(banner);

    // ZONE A: 3D Model Viewer Stage (#tink-viewer-stage)
    const viewerStage = document.createElement('a-entity');
    viewerStage.id = 'tink-viewer-stage';
    viewerStage.setAttribute('position', '-4.8 0 -3.2');

    const vPedestal = document.createElement('a-cylinder');
    vPedestal.setAttribute('radius', '1.65');
    vPedestal.setAttribute('height', '0.78');
    vPedestal.setAttribute('position', '0 0.39 0');
    vPedestal.setAttribute('material', 'color: #111827; emissive: #10b981; emissiveIntensity: 0.12');
    viewerStage.appendChild(vPedestal);

    viewerModelEl = document.createElement('a-entity');
    viewerModelEl.id = 'tink-viewer-model';
    viewerModelEl.setAttribute('position', '0 0.8 0');
    viewerModelEl.setAttribute('gltf-model', EXAMPLE_MODELS[0].asset);
    viewerModelEl.setAttribute('class', 'interactive');
    viewerModelEl.addEventListener('model-loaded', (e) => {
      const stats = countModelStats(e.detail.model);
      state.viewerTris = stats.triangles;
      state.viewerParts = stats.parts;
      onSkillExplored('tink-import');
      if (onPanelUpdate) onPanelUpdate();
    });
    viewerStage.appendChild(viewerModelEl);

    // Uploaded custom model slot (overlays viewer stage when active)
    uploadedModelEl = document.createElement('a-entity');
    uploadedModelEl.id = 'tink-uploaded-model';
    uploadedModelEl.setAttribute('position', '0 0.78 0');
    uploadedModelEl.setAttribute('visible', 'false');
    uploadedModelEl.addEventListener('model-loaded', (e) => {
      const stats = countModelStats(e.detail.model);
      state.uploadTris = stats.triangles;
      state.uploadStatus = 'loaded';
      state.uploadMessage = `Loaded "${state.uploadFileName}" (${stats.triangles.toLocaleString()} triangles, ${stats.parts.length} mesh parts).`;
      if (viewerModelEl) viewerModelEl.setAttribute('visible', 'false');
      uploadedModelEl.setAttribute('visible', 'true');
      onSkillExplored('tink-import');
      onSkillExplored('tink-transform');
      if (onPanelUpdate) onPanelUpdate();
    });
    uploadedModelEl.addEventListener('model-error', () => {
      state.uploadStatus = 'error';
      state.uploadMessage = 'Failed to parse 3D model. Ensure it is a valid glTF 2.0 .glb or self-contained .gltf file.';
      if (onPanelUpdate) onPanelUpdate();
    });
    viewerStage.appendChild(uploadedModelEl);

    viewerLabelEl = document.createElement('a-text');
    viewerLabelEl.setAttribute('value', '3D MODEL VIEWER\nSmall Modern House (modern-house.glb)');
    viewerLabelEl.setAttribute('position', '0 3.35 0');
    viewerLabelEl.setAttribute('align', 'center');
    viewerLabelEl.setAttribute('width', '5.2');
    viewerLabelEl.setAttribute('color', '#a7f3d0');
    viewerStage.appendChild(viewerLabelEl);

    rootEl.appendChild(viewerStage);

    // ZONE B: Shape Combination Studio (#tink-workbench)
    const wbStage = document.createElement('a-entity');
    wbStage.id = 'tink-workbench';
    wbStage.setAttribute('position', '0 0 -3.6');

    const wbBase = document.createElement('a-box');
    wbBase.setAttribute('width', '3.2');
    wbBase.setAttribute('height', '0.72');
    wbBase.setAttribute('depth', '2.4');
    wbBase.setAttribute('position', '0 0.36 0');
    wbBase.setAttribute('material', 'color: #0f172a; emissive: #3b82f6; emissiveIntensity: 0.14');
    wbStage.appendChild(wbBase);

    workbenchGroupEl = document.createElement('a-entity');
    workbenchGroupEl.setAttribute('position', '0 0.72 0');
    wbStage.appendChild(workbenchGroupEl);

    const wbLabel = document.createElement('a-text');
    wbLabel.setAttribute('value', 'BUILT-IN SHAPE COMBINATION STUDIO\nCombine Cubes, Spheres, Cylinders, Cones & Toruses');
    wbLabel.setAttribute('position', '0 3.35 0');
    wbLabel.setAttribute('align', 'center');
    wbLabel.setAttribute('width', '5.4');
    wbLabel.setAttribute('color', '#93c5fd');
    wbStage.appendChild(wbLabel);

    rootEl.appendChild(wbStage);
    rebuildWorkbench();

    // ZONE C: Optimisation Comparison Pad (#tink-opt-stage)
    const optStage = document.createElement('a-entity');
    optStage.id = 'tink-opt-stage';
    optStage.setAttribute('position', '4.8 0 -3.2');

    const optBase = document.createElement('a-box');
    optBase.setAttribute('width', '3.6');
    optBase.setAttribute('height', '0.72');
    optBase.setAttribute('depth', '2.0');
    optBase.setAttribute('position', '0 0.36 0');
    optBase.setAttribute('material', 'color: #111827; emissive: #8b5cf6; emissiveIntensity: 0.15');
    optStage.appendChild(optBase);

    const lowSphere = document.createElement('a-entity');
    lowSphere.setAttribute('gltf-model', '#model-sphere-lowpoly');
    lowSphere.setAttribute('position', '-0.95 0.72 0');
    lowSphere.setAttribute('axial-spin', 'speed: 22');
    lowSphere.addEventListener('model-loaded', (e) => {
      state.lowPolyTris = countModelStats(e.detail.model).triangles;
    });
    optStage.appendChild(lowSphere);

    const highSphere = document.createElement('a-entity');
    highSphere.setAttribute('gltf-model', '#model-sphere-highpoly');
    highSphere.setAttribute('position', '0.95 0.72 0');
    highSphere.setAttribute('axial-spin', 'speed: 22');
    highSphere.addEventListener('model-loaded', (e) => {
      state.highPolyTris = countModelStats(e.detail.model).triangles;
    });
    optStage.appendChild(highSphere);

    const optLabel = document.createElement('a-text');
    optLabel.setAttribute('value', 'MODEL OPTIMISATION LAB\nLeft: Low-Poly (4.9 KB)   |   Right: High-Poly (226 KB)');
    optLabel.setAttribute('position', '0 3.05 0');
    optLabel.setAttribute('align', 'center');
    optLabel.setAttribute('width', '5.5');
    optLabel.setAttribute('color', '#ddd6fe');
    optStage.appendChild(optLabel);

    rootEl.appendChild(optStage);
    rootEl.appendChild(createReturnPortal('0 0 6.8', '0 180 0'));
  }

  async function handleFileUpload(file) {
    if (!file) return;
    const name = file.name || '';
    const lower = name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      state.uploadStatus = 'error';
      state.uploadMessage = `Unsupported file "${name}". Please upload a valid .glb or .gltf 3D model.`;
      if (onPanelUpdate) onPanelUpdate();
      return;
    }

    state.uploadStatus = 'loading';
    state.uploadFileName = name;
    state.uploadMessage = `Validating & loading "${name}"...`;
    if (onPanelUpdate) onPanelUpdate();

    try {
      const buf = await file.slice(0, 64).arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (lower.endsWith('.glb')) {
        const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
        if (magic !== 'glTF') {
          throw new Error('Invalid GLB binary header (expected "glTF").');
        }
      } else {
        const txt = await file.text();
        const parsed = JSON.parse(txt);
        if (!parsed.asset || !parsed.asset.version) {
          throw new Error('Invalid GLTF JSON: missing "asset.version".');
        }
      }

      if (state.uploadUrl) URL.revokeObjectURL(state.uploadUrl);
      state.uploadUrl = URL.createObjectURL(file);

      if (uploadedModelEl) {
        uploadedModelEl.removeAttribute('gltf-model');
        uploadedModelEl.setAttribute('gltf-model', state.uploadUrl);
        applyUploadedTransform();
      }
    } catch (err) {
      state.uploadStatus = 'error';
      state.uploadMessage = err.message || 'Invalid 3D model file.';
      if (onPanelUpdate) onPanelUpdate();
    }
  }

  function applyUploadedTransform() {
    if (!uploadedModelEl) return;
    const t = state.uploadTransform;
    uploadedModelEl.setAttribute('position', `${t.x} ${t.y} ${t.z}`);
    uploadedModelEl.setAttribute('rotation', `0 ${t.rotY} 0`);
    uploadedModelEl.setAttribute('scale', `${t.scale} ${t.scale} ${t.scale}`);
  }

  function renderControls(container) {
    container.innerHTML = '';

    // Sub-tabs inside Station 3 for crisp organization
    const navRow = document.createElement('div');
    navRow.className = 'btn-row';
    const tabs = [
      { id: 'viewer', label: 'Model Viewer' },
      { id: 'builder', label: 'Shape Studio' },
      { id: 'importer', label: 'Upload GLB' },
      { id: 'optimize', label: 'Optimise' }
    ];
    tabs.forEach((t) => {
      const b = document.createElement('button');
      b.className = `btn btn-sm ${state.activeTab === t.id ? 'btn-primary' : 'btn-secondary'}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        state.activeTab = t.id;
        renderControls(container);
      });
      navRow.appendChild(b);
    });
    container.appendChild(navRow);

    if (state.activeTab === 'viewer') {
      const spec = EXAMPLE_MODELS.find((m) => m.id === state.selectedModelId) || EXAMPLE_MODELS[0];
      const card = document.createElement('div');
      card.className = 'panel-section';
      card.innerHTML = `
        <h4>3D GLB Model Viewer</h4>
        <select class="ui-select" id="tink-model-select">
          ${EXAMPLE_MODELS.map((m) => `<option value="${m.id}" ${m.id === spec.id ? 'selected' : ''}>${m.name} (${m.sizeKb})</option>`).join('')}
        </select>
        <p class="panel-note">${spec.desc}</p>
        <div class="btn-row">
          <button class="btn btn-sm btn-secondary" id="v-angle-front">Front</button>
          <button class="btn btn-sm btn-secondary" id="v-angle-side">Side</button>
          <button class="btn btn-sm btn-secondary" id="v-angle-top">Top</button>
          <button class="btn btn-sm ${state.viewerSpin ? 'btn-primary' : 'btn-accent'}" id="v-spin-btn">${state.viewerSpin ? 'Stop Spin' : 'Auto Spin'}</button>
        </div>
        <div class="control-row">
          <div class="control-label"><span>Rotate Yaw (Y)</span><strong id="val-v-roty">${state.viewerRotY}°</strong></div>
          <input type="range" id="sl-v-roty" min="-180" max="180" step="5" value="${state.viewerRotY}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Tilt Pitch (X)</span><strong id="val-v-rotx">${state.viewerRotX}°</strong></div>
          <input type="range" id="sl-v-rotx" min="-60" max="60" step="5" value="${state.viewerRotX}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Zoom / Scale</span><strong id="val-v-zoom">${state.viewerZoom.toFixed(2)}x</strong></div>
          <input type="range" id="sl-v-zoom" min="0.4" max="2.0" step="0.05" value="${state.viewerZoom}" />
        </div>
        <div class="metric-grid">
          <div class="metric-box"><span>Triangles</span><strong>${state.viewerTris.toLocaleString()}</strong></div>
          <div class="metric-box"><span>Mesh Parts</span><strong>${state.viewerParts.length}</strong></div>
        </div>
        <p class="panel-note"><strong>Parts:</strong> ${state.viewerParts.join(', ') || 'Loading...'}</p>
      `;
      container.appendChild(card);

      card.querySelector('#tink-model-select').addEventListener('change', (e) => {
        if (viewerModelEl) viewerModelEl.setAttribute('visible', 'true');
        if (uploadedModelEl) uploadedModelEl.setAttribute('visible', 'false');
        loadExampleModel(e.target.value);
      });
      card.querySelector('#v-angle-front').addEventListener('click', () => {
        state.viewerRotX = 0; state.viewerRotY = 0; syncViewerTransform(); renderControls(container);
      });
      card.querySelector('#v-angle-side').addEventListener('click', () => {
        state.viewerRotX = 0; state.viewerRotY = 90; syncViewerTransform(); renderControls(container);
      });
      card.querySelector('#v-angle-top').addEventListener('click', () => {
        state.viewerRotX = 45; state.viewerRotY = 20; syncViewerTransform(); renderControls(container);
      });
      card.querySelector('#v-spin-btn').addEventListener('click', () => {
        state.viewerSpin = !state.viewerSpin; syncViewerTransform(); renderControls(container);
      });
      card.querySelector('#sl-v-roty').addEventListener('input', (e) => {
        state.viewerRotY = parseFloat(e.target.value);
        card.querySelector('#val-v-roty').textContent = `${state.viewerRotY}°`;
        syncViewerTransform();
        onSkillExplored('tink-transform');
      });
      card.querySelector('#sl-v-rotx').addEventListener('input', (e) => {
        state.viewerRotX = parseFloat(e.target.value);
        card.querySelector('#val-v-rotx').textContent = `${state.viewerRotX}°`;
        syncViewerTransform();
      });
      card.querySelector('#sl-v-zoom').addEventListener('input', (e) => {
        state.viewerZoom = parseFloat(e.target.value);
        card.querySelector('#val-v-zoom').textContent = `${state.viewerZoom.toFixed(2)}x`;
        syncViewerTransform();
        onSkillExplored('tink-transform');
      });
    } else if (state.activeTab === 'builder') {
      const selShape = state.shapes[state.selectedShapeIdx] || state.shapes[0];
      const card = document.createElement('div');
      card.className = 'panel-section';
      card.innerHTML = `
        <h4>Shape Combination Studio</h4>
        <p class="panel-note">
          Built-in educational editor (separate from external Tinkercad). Combine primitive shapes to understand how 3D models are constructed:
        </p>
        <div class="btn-row">
          <button class="btn btn-sm btn-secondary" id="wb-preset-house">House Preset</button>
          <button class="btn btn-sm btn-secondary" id="wb-preset-ship">Spaceship Preset</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-sm btn-primary" data-add="box">+ Cube</button>
          <button class="btn btn-sm btn-primary" data-add="sphere">+ Sphere</button>
          <button class="btn btn-sm btn-primary" data-add="cylinder">+ Cylinder</button>
          <button class="btn btn-sm btn-primary" data-add="cone">+ Cone</button>
          <button class="btn btn-sm btn-primary" data-add="torus">+ Torus</button>
        </div>
        <select class="ui-select" id="wb-shape-select">
          ${state.shapes.map((s, i) => `<option value="${i}" ${i === state.selectedShapeIdx ? 'selected' : ''}>#${i + 1} ${s.name} (${s.type})</option>`).join('')}
        </select>
        ${
          selShape
            ? `
          <div class="control-row">
            <div class="control-label"><span>Pos X</span><strong>${selShape.pos[0].toFixed(2)}</strong></div>
            <input type="range" id="wb-px" min="-1.2" max="1.2" step="0.05" value="${selShape.pos[0]}" />
          </div>
          <div class="control-row">
            <div class="control-label"><span>Pos Y</span><strong>${selShape.pos[1].toFixed(2)}</strong></div>
            <input type="range" id="wb-py" min="0.2" max="2.4" step="0.05" value="${selShape.pos[1]}" />
          </div>
          <div class="control-row">
            <div class="control-label"><span>Pos Z</span><strong>${selShape.pos[2].toFixed(2)}</strong></div>
            <input type="range" id="wb-pz" min="-1.0" max="1.0" step="0.05" value="${selShape.pos[2]}" />
          </div>
          <div class="control-row">
            <div class="control-label"><span>Rotate Y</span><strong>${selShape.rotY}°</strong></div>
            <input type="range" id="wb-ry" min="0" max="360" step="5" value="${selShape.rotY}" />
          </div>
          <div class="control-row">
            <div class="control-label"><span>Uniform Size</span><strong>${selShape.scale[0].toFixed(2)}x</strong></div>
            <input type="range" id="wb-sc" min="0.15" max="1.8" step="0.05" value="${selShape.scale[0]}" />
          </div>
          <div class="btn-row">
            <button class="btn btn-sm btn-secondary" id="wb-remove-btn" ${state.shapes.length <= 1 ? 'disabled' : ''}>Remove Selected Shape</button>
          </div>
        `
            : ''
        }
      `;
      container.appendChild(card);

      card.querySelector('#wb-preset-house').addEventListener('click', () => {
        state.shapes = JSON.parse(JSON.stringify(SHAPE_PRESETS.house));
        state.selectedShapeIdx = 0;
        rebuildWorkbench();
        onSkillExplored('tink-combine');
        renderControls(container);
      });
      card.querySelector('#wb-preset-ship').addEventListener('click', () => {
        state.shapes = JSON.parse(JSON.stringify(SHAPE_PRESETS.spaceship));
        state.selectedShapeIdx = 0;
        rebuildWorkbench();
        onSkillExplored('tink-combine');
        renderControls(container);
      });
      card.querySelectorAll('[data-add]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const type = btn.getAttribute('data-add');
          state.shapes.push({
            type,
            name: `Custom ${type}`,
            pos: [0, 1.1, 0],
            rotY: 0,
            scale: [0.55, 0.55, 0.55],
            color: '#06b6d4'
          });
          state.selectedShapeIdx = state.shapes.length - 1;
          rebuildWorkbench();
          onSkillExplored('tink-combine');
          renderControls(container);
        });
      });
      card.querySelector('#wb-shape-select').addEventListener('change', (e) => {
        state.selectedShapeIdx = parseInt(e.target.value, 10);
        rebuildWorkbench();
        renderControls(container);
      });
      if (selShape) {
        const bindWb = (id, fn) => {
          card.querySelector(id).addEventListener('input', (e) => {
            fn(parseFloat(e.target.value));
            rebuildWorkbench();
            onSkillExplored('tink-transform');
          });
        };
        bindWb('#wb-px', (v) => { selShape.pos[0] = v; });
        bindWb('#wb-py', (v) => { selShape.pos[1] = v; });
        bindWb('#wb-pz', (v) => { selShape.pos[2] = v; });
        bindWb('#wb-ry', (v) => { selShape.rotY = v; });
        bindWb('#wb-sc', (v) => { selShape.scale = [v, v, v]; });
        card.querySelector('#wb-remove-btn').addEventListener('click', () => {
          if (state.shapes.length > 1) {
            state.shapes.splice(state.selectedShapeIdx, 1);
            state.selectedShapeIdx = Math.max(0, state.selectedShapeIdx - 1);
            rebuildWorkbench();
            renderControls(container);
          }
        });
      }
    } else if (state.activeTab === 'importer') {
      const t = state.uploadTransform;
      const card = document.createElement('div');
      card.className = 'panel-section';
      card.innerHTML = `
        <h4>Import Your GLB / GLTF Model</h4>
        <p class="panel-note">
          Export your design from Tinkercad or Blender as <strong>.glb</strong> or <strong>.gltf</strong>, then upload it directly into the 3D scene below:
        </p>
        <div class="upload-zone">
          <input type="file" id="tink-file-input" accept=".glb,.gltf" />
          <div style="margin-top:8px; color:${state.uploadStatus === 'error' ? '#fca5a5' : state.uploadStatus === 'loaded' ? '#6ee7b7' : '#cbd5e1'};">
            ${state.uploadStatus === 'loading' ? '⏳ ' : ''}${state.uploadMessage}
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-sm btn-secondary" id="tink-load-sample-gltf">Load Built-In sample-robot.gltf</button>
          <button class="btn btn-sm btn-secondary" id="tink-restore-viewer">Show Example Viewer</button>
        </div>
        <div class="control-row">
          <div class="control-label"><span>Model Scale</span><strong>${t.scale.toFixed(2)}x</strong></div>
          <input type="range" id="up-scale" min="0.2" max="2.5" step="0.05" value="${t.scale}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Position X</span><strong>${t.x.toFixed(2)} m</strong></div>
          <input type="range" id="up-x" min="-1.5" max="1.5" step="0.05" value="${t.x}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Position Y</span><strong>${t.y.toFixed(2)} m</strong></div>
          <input type="range" id="up-y" min="0.4" max="2.5" step="0.05" value="${t.y}" />
        </div>
        <div class="control-row">
          <div class="control-label"><span>Rotation Y</span><strong>${t.rotY}°</strong></div>
          <input type="range" id="up-ry" min="-180" max="180" step="5" value="${t.rotY}" />
        </div>
      `;
      container.appendChild(card);

      card.querySelector('#tink-file-input').addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          handleFileUpload(e.target.files[0]);
        }
      });
      card.querySelector('#tink-load-sample-gltf').addEventListener('click', () => {
        state.uploadStatus = 'loading';
        state.uploadFileName = 'sample-robot.gltf';
        state.uploadMessage = 'Loading local sample-robot.gltf...';
        if (uploadedModelEl) {
          uploadedModelEl.removeAttribute('gltf-model');
          uploadedModelEl.setAttribute('gltf-model', './assets/models/sample-robot.gltf');
          applyUploadedTransform();
        }
        renderControls(container);
      });
      card.querySelector('#tink-restore-viewer').addEventListener('click', () => {
        if (viewerModelEl) viewerModelEl.setAttribute('visible', 'true');
        if (uploadedModelEl) uploadedModelEl.setAttribute('visible', 'false');
      });
      const bindUp = (id, key) => {
        card.querySelector(id).addEventListener('input', (e) => {
          state.uploadTransform[key] = parseFloat(e.target.value);
          applyUploadedTransform();
          onSkillExplored('tink-transform');
        });
      };
      bindUp('#up-scale', 'scale');
      bindUp('#up-x', 'x');
      bindUp('#up-y', 'y');
      bindUp('#up-ry', 'rotY');
    } else {
      const card = document.createElement('div');
      card.className = 'panel-section';
      card.innerHTML = `
        <h4>Model Optimisation & File Formats</h4>
        <div class="metric-grid">
          <div class="metric-box"><span>Low-Poly Sphere</span><strong>${state.lowPolyTris} tris · 4.9 KB</strong></div>
          <div class="metric-box"><span>High-Poly Sphere</span><strong>${state.highPolyTris} tris · 226 KB</strong></div>
        </div>
        <p class="panel-note">
          <strong>Why optimise for VR?</strong> High-poly meshes multiply GPU vertex work, inflate download size (45x larger here), increase loading time, and reduce frame rates on mobile and standalone headsets.
        </p>
        <p class="panel-note">
          <strong>Checklist:</strong> Keep polygon count lean, cap textures at 512–1024px, delete hidden internal faces, and export as binary <code>.glb</code>.
        </p>
        <div class="code-label">A-Frame GLB Loading Code</div>
        <pre class="code-block">&lt;a-assets&gt;
  &lt;a-asset-item id="model-house" src="./assets/models/modern-house.glb"&gt;&lt;/a-asset-item&gt;
&lt;/a-assets&gt;
&lt;a-entity gltf-model="#model-house" position="0 0.8 0" scale="1 1 1"&gt;&lt;/a-entity&gt;</pre>
      `;
      container.appendChild(card);
      onSkillExplored('tink-optimise');
      onSkillExplored('tink-formats');
    }
  }

  return {
    id: 'tinkercad',
    spawnPosition: '0 0 4.2',
    bounds: 9.5,
    build: buildScene,
    renderControls,
    handleFileUpload
  };
}
