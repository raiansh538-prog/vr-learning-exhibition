/**
 * Station 1: The Virtual School Gallery
 * Demonstrates HTML structure, A-Frame primitives, scene/entity hierarchy,
 * 3D (x, y, z) positioning, image assets, and 3D text components.
 */

import { createReturnPortal } from './exhibition-hall.js';

export const GALLERY_ARTWORKS = [
  {
    id: 'art-cosmic-horizon',
    assetId: '#art-cosmic-horizon',
    title: 'Cosmic Horizon',
    artist: 'Aarav Patel (Grade 9)',
    desc: 'Layered digital gradient depicting distant exoplanets above twilight ridges.',
    pos: '-4.2 2.25 -7.75',
    rot: '0 0 0'
  },
  {
    id: 'art-bauhaus-study',
    assetId: '#art-bauhaus-study',
    title: 'Bauhaus Geometry Study',
    artist: 'Maya Lin (Grade 10)',
    desc: 'Primary colour balance using intersecting geometric primitives.',
    pos: '4.2 2.25 -7.75',
    rot: '0 0 0'
  },
  {
    id: 'art-cyber-wave',
    assetId: '#art-cyber-wave',
    title: 'Cyber Wave Grid',
    artist: 'Liam Chen (Grade 9)',
    desc: 'Trigonometric interference waves plotted over a glowing VR coordinate grid.',
    pos: '-8.75 2.25 -2.6',
    rot: '0 90 0'
  },
  {
    id: 'art-harmonic-orbits',
    assetId: '#art-harmonic-orbits',
    title: 'Harmonic Orbits',
    artist: 'Sofia Rodriguez (Grade 11)',
    desc: 'Radial symmetry inspired by planetary resonance and polar coordinates.',
    pos: '-8.75 2.25 2.6',
    rot: '0 90 0'
  },
  {
    id: 'art-blueprint',
    assetId: '#art-blueprint',
    title: 'Pavilion Blueprint',
    artist: 'Noah Kim (Grade 10)',
    desc: 'Architectural elevation study prepared before 3D modelling in Tinkercad.',
    pos: '8.75 2.25 -2.6',
    rot: '0 -90 0'
  },
  {
    id: 'art-aurora',
    assetId: '#art-aurora',
    title: 'Emerald Aurora',
    artist: 'Zara Ahmed (Grade 8)',
    desc: 'Atmospheric light bands rendered with smooth Gaussian colour blending.',
    pos: '8.75 2.25 2.6',
    rot: '0 -90 0'
  }
];

export function createGalleryStation(rootEl, { onSkillExplored, onPanelUpdate }) {
  const state = {
    xyz: { x: 0, y: 1.5, z: -1.5 },
    featuredAsset: '#art-cosmic-horizon',
    selectedEntity: {
      name: 'Demo Sculpture (#gal-xyz-cube)',
      tag: 'a-box',
      id: 'gal-xyz-cube',
      position: '0 1.5 -1.5',
      rotation: '0 25 0',
      extra: 'color="#06b6d4" width="0.7" height="0.7" depth="0.7"',
      notes: 'Adjust the X, Y, Z sliders to move this entity live in 3D space.'
    }
  };

  let xyzDemoCube = null;
  let featureImageEl = null;
  let featureCaptionEl = null;
  let xyzLabelEl = null;

  function buildScene() {
    rootEl.innerHTML = '';

    // Gallery floor & ceiling
    const floor = document.createElement('a-plane');
    floor.setAttribute('width', '18');
    floor.setAttribute('height', '16.5');
    floor.setAttribute('rotation', '-90 0 0');
    floor.setAttribute('material', 'src: #tex-museum-floor; repeat: 11 10; roughness: 0.55; metalness: 0.12');
    rootEl.appendChild(floor);

    const ceiling = document.createElement('a-plane');
    ceiling.setAttribute('width', '18');
    ceiling.setAttribute('height', '16.5');
    ceiling.setAttribute('position', '0 5.4 0');
    ceiling.setAttribute('rotation', '90 0 0');
    ceiling.setAttribute('material', 'color: #0b1220; roughness: 0.9');
    rootEl.appendChild(ceiling);

    // Gallery room walls
    const walls = [
      { w: 18, h: 5.4, pos: '0 2.7 -8', rot: '0 0 0' },
      { w: 18, h: 5.4, pos: '0 2.7 8.2', rot: '0 180 0' },
      { w: 16.5, h: 5.4, pos: '-9 2.7 0.1', rot: '0 90 0' },
      { w: 16.5, h: 5.4, pos: '9 2.7 0.1', rot: '0 -90 0' }
    ];
    walls.forEach((w) => {
      const wall = document.createElement('a-plane');
      wall.setAttribute('width', String(w.w));
      wall.setAttribute('height', String(w.h));
      wall.setAttribute('position', w.pos);
      wall.setAttribute('rotation', w.rot);
      wall.setAttribute('material', 'color: #162238; roughness: 0.88');
      rootEl.appendChild(wall);

      // Subtle baseboard trim
      const trim = document.createElement('a-box');
      trim.setAttribute('width', String(w.w));
      trim.setAttribute('height', '0.24');
      trim.setAttribute('depth', '0.06');
      trim.setAttribute('position', w.pos.replace('2.7', '0.12'));
      trim.setAttribute('rotation', w.rot);
      trim.setAttribute('material', 'color: #0b1120');
      rootEl.appendChild(trim);
    });

    // Warm gallery ceiling light bars
    [-3.5, 3.5].forEach((lx) => {
      const lightBar = document.createElement('a-box');
      lightBar.setAttribute('width', '0.25');
      lightBar.setAttribute('height', '0.08');
      lightBar.setAttribute('depth', '11');
      lightBar.setAttribute('position', `${lx} 5.32 0`);
      lightBar.setAttribute('material', 'color: #e0f2fe; emissive: #bae6fd; emissiveIntensity: 0.85; shader: flat');
      rootEl.appendChild(lightBar);
    });

    // Gallery Title Banner (#gal-welcome-sign)
    const banner = document.createElement('a-entity');
    banner.id = 'gal-welcome-sign';
    banner.setAttribute('position', '0 4.45 -7.86');
    const title = document.createElement('a-text');
    title.setAttribute('value', 'THE VIRTUAL SCHOOL GALLERY');
    title.setAttribute('align', 'center');
    title.setAttribute('width', '9.5');
    title.setAttribute('color', '#38bdf8');
    banner.appendChild(title);

    const sub = document.createElement('a-text');
    sub.setAttribute('value', 'HTML Structure  |  A-Frame Entities  |  3D Coordinates  |  Click any frame to inspect');
    sub.setAttribute('position', '0 -0.42 0');
    sub.setAttribute('align', 'center');
    sub.setAttribute('width', '6.2');
    sub.setAttribute('color', '#cbd5e1');
    banner.appendChild(sub);
    rootEl.appendChild(banner);

    // Directional signs
    const dirLeft = document.createElement('a-text');
    dirLeft.setAttribute('value', '← WEST WING: Mathematical & Wave Art');
    dirLeft.setAttribute('position', '-6.8 3.9 -7.84');
    dirLeft.setAttribute('width', '4.2');
    dirLeft.setAttribute('color', '#93c5fd');
    rootEl.appendChild(dirLeft);

    const dirRight = document.createElement('a-text');
    dirRight.setAttribute('value', 'EAST WING: Architecture & Sky Studies →');
    dirRight.setAttribute('position', '2.4 3.9 -7.84');
    dirRight.setAttribute('width', '4.2');
    dirRight.setAttribute('color', '#93c5fd');
    rootEl.appendChild(dirRight);

    // Reception Area (#gal-reception)
    const reception = document.createElement('a-entity');
    reception.id = 'gal-reception';
    reception.setAttribute('position', '-5.8 0 4.6');
    reception.setAttribute('rotation', '0 35 0');

    const desk = document.createElement('a-box');
    desk.setAttribute('width', '2.5');
    desk.setAttribute('height', '1.0');
    desk.setAttribute('depth', '0.9');
    desk.setAttribute('position', '0 0.5 0');
    desk.setAttribute('class', 'interactive');
    desk.setAttribute('material', 'color: #1e293b; metalness: 0.25; roughness: 0.5');
    desk.addEventListener('click', () => {
      selectEntity({
        name: 'Gallery Reception Desk',
        tag: 'a-box',
        id: 'gal-reception-desk',
        position: '-5.8 0.5 4.6',
        rotation: '0 35 0',
        extra: 'width="2.5" height="1.0" depth="0.9" color="#1e293b"',
        notes: 'Built from a simple <a-box> primitive grouped inside the #gal-reception parent entity.'
      });
      onSkillExplored('gal-primitives');
    });
    reception.appendChild(desk);

    const deskStrip = document.createElement('a-box');
    deskStrip.setAttribute('width', '2.52');
    deskStrip.setAttribute('height', '0.08');
    deskStrip.setAttribute('depth', '0.92');
    deskStrip.setAttribute('position', '0 0.96 0');
    deskStrip.setAttribute('material', 'color: #06b6d4; emissive: #06b6d4; emissiveIntensity: 0.55');
    reception.appendChild(deskStrip);

    const deskLabel = document.createElement('a-text');
    deskLabel.setAttribute('value', 'EXHIBITION RECEPTION\nVisitor Guide & Info');
    deskLabel.setAttribute('position', '0 1.48 0');
    deskLabel.setAttribute('align', 'center');
    deskLabel.setAttribute('width', '4.2');
    deskLabel.setAttribute('color', '#e0f2fe');
    reception.appendChild(deskLabel);
    rootEl.appendChild(reception);

    // Featured Asset Switcher Showcase Frame on North Center Wall (#gal-feature-wall)
    const featureWall = document.createElement('a-entity');
    featureWall.id = 'gal-feature-wall';
    featureWall.setAttribute('position', '0 2.35 -7.75');

    const fFrame = document.createElement('a-box');
    fFrame.setAttribute('width', '3.1');
    fFrame.setAttribute('height', '2.35');
    fFrame.setAttribute('depth', '0.1');
    fFrame.setAttribute('material', 'color: #0f172a; emissive: #3b82f6; emissiveIntensity: 0.18');
    featureWall.appendChild(fFrame);

    featureImageEl = document.createElement('a-image');
    featureImageEl.id = 'gal-feature-image';
    featureImageEl.setAttribute('src', state.featuredAsset);
    featureImageEl.setAttribute('width', '2.75');
    featureImageEl.setAttribute('height', '1.98');
    featureImageEl.setAttribute('position', '0 0.04 0.06');
    featureImageEl.setAttribute('class', 'interactive');
    featureImageEl.addEventListener('click', () => {
      const art = GALLERY_ARTWORKS.find((a) => a.assetId === state.featuredAsset) || GALLERY_ARTWORKS[0];
      selectEntity({
        name: `Featured Asset Display (${art.title})`,
        tag: 'a-image',
        id: 'gal-feature-image',
        position: '0 2.39 -7.69',
        rotation: '0 0 0',
        extra: `src="${state.featuredAsset}" width="2.75" height="1.98"`,
        notes: 'Uses A-Frame <a-assets> preloading so switching src="#art-..." updates the GPU texture instantly.'
      });
      onSkillExplored('gal-assets');
    });
    featureWall.appendChild(featureImageEl);

    featureCaptionEl = document.createElement('a-text');
    featureCaptionEl.setAttribute('value', 'FEATURED ASSET WALL: #art-cosmic-horizon');
    featureCaptionEl.setAttribute('position', '0 -1.38 0.06');
    featureCaptionEl.setAttribute('align', 'center');
    featureCaptionEl.setAttribute('width', '4.8');
    featureCaptionEl.setAttribute('color', '#38bdf8');
    featureWall.appendChild(featureCaptionEl);

    rootEl.appendChild(featureWall);

    // 6 Framed Student Artworks with Plaques
    GALLERY_ARTWORKS.forEach((art, idx) => {
      const group = document.createElement('a-entity');
      group.id = `gal-art-${idx}`;
      group.setAttribute('position', art.pos);
      group.setAttribute('rotation', art.rot);

      const frame = document.createElement('a-box');
      frame.setAttribute('width', '2.5');
      frame.setAttribute('height', '1.92');
      frame.setAttribute('depth', '0.08');
      frame.setAttribute('material', 'color: #0f172a; metalness: 0.35; roughness: 0.45');
      group.appendChild(frame);

      const canvas = document.createElement('a-image');
      canvas.setAttribute('src', art.assetId);
      canvas.setAttribute('width', '2.22');
      canvas.setAttribute('height', '1.66');
      canvas.setAttribute('position', '0 0 0.05');
      canvas.setAttribute('class', 'interactive');
      canvas.setAttribute('interactive-hover', 'scaleBoost: 1.04');
      canvas.addEventListener('click', () => {
        selectEntity({
          name: `${art.title} — ${art.artist}`,
          tag: 'a-entity',
          id: group.id,
          position: art.pos,
          rotation: art.rot,
          extra: `child <a-image src="${art.assetId}"> + <a-text value="${art.title}">`,
          notes: art.desc
        });
        onSkillExplored('gal-hierarchy');
        onSkillExplored('gal-text');
      });
      group.appendChild(canvas);

      // Wall plaque beneath frame
      const plaqueBg = document.createElement('a-box');
      plaqueBg.setAttribute('width', '2.1');
      plaqueBg.setAttribute('height', '0.46');
      plaqueBg.setAttribute('depth', '0.03');
      plaqueBg.setAttribute('position', '0 -1.28 0.02');
      plaqueBg.setAttribute('material', 'color: #09101f');
      group.appendChild(plaqueBg);

      const plaqueTxt = document.createElement('a-text');
      plaqueTxt.setAttribute('value', `${art.title}\n${art.artist}`);
      plaqueTxt.setAttribute('position', '0 -1.28 0.05');
      plaqueTxt.setAttribute('align', 'center');
      plaqueTxt.setAttribute('width', '3.5');
      plaqueTxt.setAttribute('color', '#e2e8f0');
      group.appendChild(plaqueTxt);

      rootEl.appendChild(group);
    });

    // Live 3D Coordinate Demonstration Pedestal (#gal-xyz-demo)
    const demoRoot = document.createElement('a-entity');
    demoRoot.id = 'gal-xyz-demo';
    demoRoot.setAttribute('position', '0 0 0');

    const axisFloor = document.createElement('a-circle');
    axisFloor.setAttribute('radius', '2.2');
    axisFloor.setAttribute('rotation', '-90 0 0');
    axisFloor.setAttribute('position', '0 0.02 -1.5');
    axisFloor.setAttribute('material', 'color: #0f172a; opacity: 0.85');
    demoRoot.appendChild(axisFloor);

    // Axis helper bars (X=red, Y=green, Z=blue) centered at (0, 0.05, -1.5)
    const axX = document.createElement('a-box');
    axX.setAttribute('width', '3.6');
    axX.setAttribute('height', '0.03');
    axX.setAttribute('depth', '0.03');
    axX.setAttribute('position', '0 0.05 -1.5');
    axX.setAttribute('material', 'color: #ef4444; shader: flat');
    demoRoot.appendChild(axX);

    const axY = document.createElement('a-box');
    axY.setAttribute('width', '0.03');
    axY.setAttribute('height', '3.0');
    axY.setAttribute('depth', '0.03');
    axY.setAttribute('position', '0 1.5 -1.5');
    axY.setAttribute('material', 'color: #10b981; shader: flat');
    demoRoot.appendChild(axY);

    const axZ = document.createElement('a-box');
    axZ.setAttribute('width', '0.03');
    axZ.setAttribute('height', '0.03');
    axZ.setAttribute('depth', '3.6');
    axZ.setAttribute('position', '0 0.05 -1.5');
    axZ.setAttribute('material', 'color: #3b82f6; shader: flat');
    demoRoot.appendChild(axZ);

    xyzDemoCube = document.createElement('a-box');
    xyzDemoCube.id = 'gal-xyz-cube';
    xyzDemoCube.setAttribute('width', '0.68');
    xyzDemoCube.setAttribute('height', '0.68');
    xyzDemoCube.setAttribute('depth', '0.68');
    xyzDemoCube.setAttribute('position', `${state.xyz.x} ${state.xyz.y} ${state.xyz.z}`);
    xyzDemoCube.setAttribute('rotation', '0 25 0');
    xyzDemoCube.setAttribute('class', 'interactive');
    xyzDemoCube.setAttribute('material', 'color: #06b6d4; emissive: #3b82f6; emissiveIntensity: 0.35; metalness: 0.3');
    xyzDemoCube.addEventListener('click', () => {
      selectEntity({
        name: '3D Position Demo Cube (#gal-xyz-cube)',
        tag: 'a-box',
        id: 'gal-xyz-cube',
        position: `${state.xyz.x.toFixed(2)} ${state.xyz.y.toFixed(2)} ${state.xyz.z.toFixed(2)}`,
        rotation: '0 25 0',
        extra: 'width="0.68" height="0.68" depth="0.68" color="#06b6d4"',
        notes: 'X moves Left/Right, Y moves Up/Down, Z moves Forward/Back.'
      });
      onSkillExplored('gal-xyz');
    });
    demoRoot.appendChild(xyzDemoCube);

    xyzLabelEl = document.createElement('a-text');
    xyzLabelEl.setAttribute('value', `LIVE 3D POSITION: (${state.xyz.x.toFixed(1)}, ${state.xyz.y.toFixed(1)}, ${state.xyz.z.toFixed(1)})`);
    xyzLabelEl.setAttribute('position', '0 3.35 -1.5');
    xyzLabelEl.setAttribute('align', 'center');
    xyzLabelEl.setAttribute('width', '5.2');
    xyzLabelEl.setAttribute('color', '#38bdf8');
    demoRoot.appendChild(xyzLabelEl);

    rootEl.appendChild(demoRoot);

    // Return Portal at South Entrance
    rootEl.appendChild(createReturnPortal('0 0 6.8', '0 180 0'));
  }

  function selectEntity(info) {
    state.selectedEntity = info;
    onSkillExplored('gal-html');
    onSkillExplored('gal-styling');
    if (onPanelUpdate) onPanelUpdate();
  }

  function updateXYZ(axis, val) {
    state.xyz[axis] = parseFloat(val);
    if (xyzDemoCube) {
      xyzDemoCube.setAttribute('position', {
        x: state.xyz.x,
        y: state.xyz.y,
        z: state.xyz.z
      });
    }
    if (xyzLabelEl) {
      xyzLabelEl.setAttribute(
        'value',
        `LIVE 3D POSITION: (${state.xyz.x.toFixed(1)}, ${state.xyz.y.toFixed(1)}, ${state.xyz.z.toFixed(1)})`
      );
    }
    state.selectedEntity = {
      name: '3D Position Demo Cube (#gal-xyz-cube)',
      tag: 'a-box',
      id: 'gal-xyz-cube',
      position: `${state.xyz.x.toFixed(2)} ${state.xyz.y.toFixed(2)} ${state.xyz.z.toFixed(2)}`,
      rotation: '0 25 0',
      extra: 'width="0.68" height="0.68" depth="0.68" color="#06b6d4"',
      notes: 'X = horizontal, Y = vertical height, Z = depth.'
    };
    onSkillExplored('gal-xyz');
  }

  function setFeaturedAsset(assetId) {
    state.featuredAsset = assetId;
    if (featureImageEl) {
      featureImageEl.setAttribute('src', assetId);
    }
    if (featureCaptionEl) {
      featureCaptionEl.setAttribute('value', `FEATURED ASSET WALL: ${assetId}`);
    }
    onSkillExplored('gal-assets');
  }

  function renderControls(container) {
    container.innerHTML = '';

    // 1. Live 3D Position Sliders
    const posCard = document.createElement('div');
    posCard.className = 'panel-section';
    posCard.innerHTML = `
      <h4>3D Position Demonstration (X, Y, Z)</h4>
      <p class="panel-note">
        <strong>X</strong> = Horizontal (Left/Right) · <strong>Y</strong> = Vertical (Up/Down) · <strong>Z</strong> = Depth (Near/Far)
      </p>
      <div class="control-row">
        <div class="control-label"><span>X Coordinate (Horizontal)</span><strong id="val-gal-x">${state.xyz.x.toFixed(1)} m</strong></div>
        <input type="range" id="slider-gal-x" min="-2.5" max="2.5" step="0.1" value="${state.xyz.x}" />
      </div>
      <div class="control-row">
        <div class="control-label"><span>Y Coordinate (Vertical)</span><strong id="val-gal-y">${state.xyz.y.toFixed(1)} m</strong></div>
        <input type="range" id="slider-gal-y" min="0.5" max="3.0" step="0.1" value="${state.xyz.y}" />
      </div>
      <div class="control-row">
        <div class="control-label"><span>Z Coordinate (Depth)</span><strong id="val-gal-z">${state.xyz.z.toFixed(1)} m</strong></div>
        <input type="range" id="slider-gal-z" min="-3.5" max="1.0" step="0.1" value="${state.xyz.z}" />
      </div>
      <button class="btn btn-sm btn-secondary" id="gal-reset-xyz">Reset Demo Position</button>
    `;
    container.appendChild(posCard);

    // 2. Image Asset Switcher
    const assetCard = document.createElement('div');
    assetCard.className = 'panel-section';
    assetCard.innerHTML = `
      <h4>Image Asset Demonstration</h4>
      <p class="panel-note">Switch preloaded <code>&lt;a-assets&gt;</code> textures on the Featured North Wall Frame:</p>
      <select class="ui-select" id="gal-asset-select">
        ${GALLERY_ARTWORKS.map(
          (a) => `<option value="${a.assetId}" ${a.assetId === state.featuredAsset ? 'selected' : ''}>${a.title} (${a.assetId})</option>`
        ).join('')}
      </select>
      <div class="code-label">Live A-Frame Asset Binding</div>
      <pre class="code-block" id="gal-asset-code">&lt;img id="${state.featuredAsset.slice(1)}" src="./assets/images/${state.featuredAsset.slice(1)}.png" /&gt;
&lt;a-image src="${state.featuredAsset}" width="2.75" height="1.98"&gt;&lt;/a-image&gt;</pre>
    `;
    container.appendChild(assetCard);

    // 3. Entity & Scene Inspector
    const sel = state.selectedEntity;
    const inspectorCard = document.createElement('div');
    inspectorCard.className = 'panel-section';
    inspectorCard.innerHTML = `
      <h4>Scene & Entity Inspector</h4>
      <p class="panel-note">Click any framed painting, the Reception Desk, or the Demo Cube in 3D to inspect its entity code:</p>
      <div style="font-size:0.84rem; color:#f8fafc;"><strong>Selected:</strong> ${sel.name}</div>
      <p class="panel-note">${sel.notes}</p>
      <div class="code-label">HTML / A-Frame Entity Code</div>
      <pre class="code-block" id="gal-entity-code"></pre>
    `;
    inspectorCard.querySelector('#gal-entity-code').textContent = `<${sel.tag} id="${sel.id}"\n  position="${sel.position}"\n  rotation="${sel.rotation}"\n  ${sel.extra}>\n</${sel.tag}>`;
    container.appendChild(inspectorCard);

    // Wire inputs
    ['x', 'y', 'z'].forEach((axis) => {
      const slider = posCard.querySelector(`#slider-gal-${axis}`);
      const valEl = posCard.querySelector(`#val-gal-${axis}`);
      slider.addEventListener('input', (e) => {
        updateXYZ(axis, e.target.value);
        valEl.textContent = `${parseFloat(e.target.value).toFixed(1)} m`;
        const codeEl = inspectorCard.querySelector('#gal-entity-code');
        if (codeEl) {
          codeEl.textContent = `<a-box id="gal-xyz-cube"\n  position="${state.xyz.x.toFixed(2)} ${state.xyz.y.toFixed(2)} ${state.xyz.z.toFixed(2)}"\n  rotation="0 25 0"\n  width="0.68" height="0.68" depth="0.68" color="#06b6d4">\n</a-box>`;
        }
      });
    });

    posCard.querySelector('#gal-reset-xyz').addEventListener('click', () => {
      state.xyz = { x: 0, y: 1.5, z: -1.5 };
      updateXYZ('x', 0);
      updateXYZ('y', 1.5);
      updateXYZ('z', -1.5);
      renderControls(container);
    });

    assetCard.querySelector('#gal-asset-select').addEventListener('change', (e) => {
      setFeaturedAsset(e.target.value);
      const codeEl = assetCard.querySelector('#gal-asset-code');
      if (codeEl) {
        const idClean = e.target.value.slice(1);
        codeEl.textContent = `<img id="${idClean}" src="./assets/images/${idClean}.png" />\n<a-image src="${e.target.value}" width="2.75" height="1.98"></a-image>`;
      }
    });
  }

  return {
    id: 'gallery',
    spawnPosition: '0 0 4.5',
    bounds: 8.1,
    build: buildScene,
    renderControls
  };
}
