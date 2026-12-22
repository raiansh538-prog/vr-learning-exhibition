/**
 * Central 3D Virtual Exhibition Hall
 * Connects all four interactive VR learning stations via themed 3D portals,
 * live miniature previews, directional floor guides, and a central welcome kiosk.
 */

export function createReturnPortal(position = '0 0 11', rotation = '0 180 0') {
  const wrap = document.createElement('a-entity');
  wrap.setAttribute('position', position);
  wrap.setAttribute('rotation', rotation);

  const arch = document.createElement('a-torus');
  arch.setAttribute('radius', '1.45');
  arch.setAttribute('radius-tubular', '0.07');
  arch.setAttribute('arc', '180');
  arch.setAttribute('position', '0 1.4 0');
  arch.setAttribute('material', 'color: #06b6d4; emissive: #06b6d4; emissiveIntensity: 0.65');
  wrap.appendChild(arch);

  const pad = document.createElement('a-cylinder');
  pad.setAttribute('radius', '1.35');
  pad.setAttribute('height', '0.08');
  pad.setAttribute('position', '0 0.04 0');
  pad.setAttribute('class', 'interactive');
  pad.setAttribute('portal-gate', 'stationId: hall; triggerRadius: 1.5');
  pad.setAttribute('interactive-hover', 'scaleBoost: 1.05');
  pad.setAttribute('material', 'color: #0f172a; emissive: #06b6d4; emissiveIntensity: 0.35');
  wrap.appendChild(pad);

  const door = document.createElement('a-plane');
  door.setAttribute('width', '2.1');
  door.setAttribute('height', '2.2');
  door.setAttribute('position', '0 1.2 0');
  door.setAttribute('class', 'interactive');
  door.setAttribute('portal-gate', 'stationId: hall; triggerRadius: 1.5');
  door.setAttribute('material', 'color: #06b6d4; opacity: 0.18; transparent: true; side: double; shader: flat');
  wrap.appendChild(door);

  const label = document.createElement('a-text');
  label.setAttribute('value', 'RETURN TO EXHIBITION HALL\n(Click, Gaze, or Walk In)');
  label.setAttribute('position', '0 3.15 0');
  label.setAttribute('align', 'center');
  label.setAttribute('width', '5.5');
  label.setAttribute('color', '#e0f2fe');
  wrap.appendChild(label);

  return wrap;
}

export function buildExhibitionHall(rootEl, { onEnterStation }) {
  rootEl.innerHTML = '';

  // Environment floor & structural rotunda
  const floor = document.createElement('a-circle');
  floor.setAttribute('radius', '24');
  floor.setAttribute('rotation', '-90 0 0');
  floor.setAttribute('material', 'src: #tex-museum-floor; repeat: 14 14; roughness: 0.72; metalness: 0.1');
  rootEl.appendChild(floor);

  const outerWall = document.createElement('a-cylinder');
  outerWall.setAttribute('radius', '23.8');
  outerWall.setAttribute('height', '9');
  outerWall.setAttribute('position', '0 4.5 0');
  outerWall.setAttribute('open-ended', 'true');
  outerWall.setAttribute('material', 'color: #0b1324; side: back; roughness: 0.9');
  rootEl.appendChild(outerWall);

  // Overhead illuminated rotunda rings
  [6, 13].forEach((r, idx) => {
    const ring = document.createElement('a-ring');
    ring.setAttribute('radius-inner', String(r - 0.08));
    ring.setAttribute('radius-outer', String(r + 0.08));
    ring.setAttribute('rotation', '-90 0 0');
    ring.setAttribute('position', '0 0.02 0');
    ring.setAttribute('material', `color: ${idx === 0 ? '#06b6d4' : '#3b82f6'}; shader: flat; opacity: 0.65`);
    rootEl.appendChild(ring);
  });

  const ceilingHalo = document.createElement('a-torus');
  ceilingHalo.setAttribute('radius', '11');
  ceilingHalo.setAttribute('radius-tubular', '0.12');
  ceilingHalo.setAttribute('rotation', '90 0 0');
  ceilingHalo.setAttribute('position', '0 7.6 0');
  ceilingHalo.setAttribute('material', 'color: #1e3a8a; emissive: #3b82f6; emissiveIntensity: 0.6');
  rootEl.appendChild(ceilingHalo);

  // Central Welcome Kiosk
  const kiosk = document.createElement('a-entity');
  kiosk.id = 'hall-kiosk';
  kiosk.setAttribute('position', '0 0 0');

  const plinth = document.createElement('a-cylinder');
  plinth.setAttribute('radius', '1.4');
  plinth.setAttribute('height', '0.9');
  plinth.setAttribute('position', '0 0.45 0');
  plinth.setAttribute('material', 'color: #111827; metalness: 0.4; roughness: 0.5');
  kiosk.appendChild(plinth);

  const orb = document.createElement('a-octahedron');
  orb.setAttribute('radius', '0.45');
  orb.setAttribute('position', '0 1.65 0');
  orb.setAttribute('material', 'color: #06b6d4; emissive: #3b82f6; emissiveIntensity: 0.55; wireframe: true');
  orb.setAttribute('axial-spin', 'speed: 28');
  orb.setAttribute('float-bob', 'amplitude: 0.12; speed: 1.8');
  kiosk.appendChild(orb);

  const titleText = document.createElement('a-text');
  titleText.setAttribute('value', 'INTERACTIVE VR LEARNING EXHIBITION\nExplore. Create. Interact. Understand.');
  titleText.setAttribute('position', '0 3.1 0');
  titleText.setAttribute('align', 'center');
  titleText.setAttribute('width', '8');
  titleText.setAttribute('color', '#f8fafc');
  kiosk.appendChild(titleText);

  const subText = document.createElement('a-text');
  subText.setAttribute('value', 'Walk with WASD, drag to look, or click any glowing portal below');
  subText.setAttribute('position', '0 2.45 0');
  subText.setAttribute('align', 'center');
  subText.setAttribute('width', '5.8');
  subText.setAttribute('color', '#38bdf8');
  kiosk.appendChild(subText);

  rootEl.appendChild(kiosk);

  // 4 Station Portals
  const portalSpecs = [
    {
      id: 'gallery',
      elId: 'portal-gallery',
      pos: '0 0 -13.5',
      rot: '0 0 0',
      color: '#3b82f6',
      num: 'STATION 01',
      title: 'The Virtual School Gallery',
      desc: 'HTML, A-Frame Entities & 3D Coordinates',
      guidePos: '0 0.03 -6.5',
      preview: () => {
        const g = document.createElement('a-entity');
        g.setAttribute('position', '0 1.75 0');
        g.setAttribute('float-bob', 'amplitude: 0.1; speed: 1.5');
        const frame = document.createElement('a-box');
        frame.setAttribute('width', '1.2');
        frame.setAttribute('height', '0.9');
        frame.setAttribute('depth', '0.06');
        frame.setAttribute('color', '#1e293b');
        const img = document.createElement('a-image');
        img.setAttribute('src', '#art-cosmic-horizon');
        img.setAttribute('width', '1.05');
        img.setAttribute('height', '0.76');
        img.setAttribute('position', '0 0 0.04');
        g.appendChild(frame);
        g.appendChild(img);
        return g;
      }
    },
    {
      id: 'solar',
      elId: 'portal-solar',
      pos: '13.5 0 0',
      rot: '0 -90 0',
      color: '#f59e0b',
      num: 'STATION 02',
      title: 'Solar System Walk',
      desc: 'Spheres, Orbits, Scale & Animation',
      guidePos: '6.5 0.03 0',
      preview: () => {
        const g = document.createElement('a-entity');
        g.setAttribute('position', '0 1.75 0');
        g.setAttribute('axial-spin', 'speed: 25');
        const planet = document.createElement('a-sphere');
        planet.setAttribute('radius', '0.36');
        planet.setAttribute('material', 'color: #eab308; emissive: #f59e0b; emissiveIntensity: 0.25');
        const ring = document.createElement('a-ring');
        ring.setAttribute('radius-inner', '0.5');
        ring.setAttribute('radius-outer', '0.78');
        ring.setAttribute('rotation', '-68 18 0');
        ring.setAttribute('material', 'color: #fde68a; side: double; opacity: 0.8');
        g.appendChild(planet);
        g.appendChild(ring);
        return g;
      }
    },
    {
      id: 'tinkercad',
      elId: 'portal-tinkercad',
      pos: '0 0 13.5',
      rot: '0 180 0',
      color: '#10b981',
      num: 'STATION 03',
      title: 'From Tinkercad to VR',
      desc: '3D Modelling, GLB Import & Optimisation',
      guidePos: '0 0.03 6.5',
      preview: () => {
        const g = document.createElement('a-entity');
        g.setAttribute('position', '0 1.35 0');
        g.setAttribute('axial-spin', 'speed: 24');
        const model = document.createElement('a-entity');
        model.setAttribute('gltf-model', '#model-spaceship');
        model.setAttribute('scale', '0.45 0.45 0.45');
        g.appendChild(model);
        return g;
      }
    },
    {
      id: 'interaction',
      elId: 'portal-interaction',
      pos: '-13.5 0 0',
      rot: '0 90 0',
      color: '#8b5cf6',
      num: 'STATION 04',
      title: 'Interaction Zone',
      desc: 'JavaScript, Events, Cursors & Gaze VR',
      guidePos: '-6.5 0.03 0',
      preview: () => {
        const g = document.createElement('a-entity');
        g.setAttribute('position', '0 1.75 0');
        g.setAttribute('float-bob', 'amplitude: 0.14; speed: 2.1');
        g.setAttribute('axial-spin', 'speed: 40');
        const cube = document.createElement('a-box');
        cube.setAttribute('width', '0.58');
        cube.setAttribute('height', '0.58');
        cube.setAttribute('depth', '0.58');
        cube.setAttribute('material', 'color: #8b5cf6; emissive: #06b6d4; emissiveIntensity: 0.35');
        g.appendChild(cube);
        return g;
      }
    }
  ];

  portalSpecs.forEach((spec) => {
    // Floor runner strip from center to portal
    const runner = document.createElement('a-box');
    runner.setAttribute('width', '0.4');
    runner.setAttribute('height', '0.02');
    runner.setAttribute('depth', '8.2');
    runner.setAttribute('position', spec.guidePos);
    if (spec.id === 'solar' || spec.id === 'interaction') {
      runner.setAttribute('rotation', '0 90 0');
    }
    runner.setAttribute('material', `color: ${spec.color}; emissive: ${spec.color}; emissiveIntensity: 0.45; opacity: 0.7`);
    rootEl.appendChild(runner);

    // Portal assembly
    const portal = document.createElement('a-entity');
    portal.id = spec.elId;
    portal.setAttribute('position', spec.pos);
    portal.setAttribute('rotation', spec.rot);

    // Left & right pillars
    [-1.85, 1.85].forEach((px) => {
      const pillar = document.createElement('a-box');
      pillar.setAttribute('width', '0.26');
      pillar.setAttribute('height', '3.5');
      pillar.setAttribute('depth', '0.35');
      pillar.setAttribute('position', `${px} 1.75 0`);
      pillar.setAttribute('material', `color: #1e293b; emissive: ${spec.color}; emissiveIntensity: 0.18`);
      portal.appendChild(pillar);
    });

    // Top beam
    const lintel = document.createElement('a-box');
    lintel.setAttribute('width', '4.1');
    lintel.setAttribute('height', '0.32');
    lintel.setAttribute('depth', '0.4');
    lintel.setAttribute('position', '0 3.55 0');
    lintel.setAttribute('material', `color: #0f172a; emissive: ${spec.color}; emissiveIntensity: 0.4`);
    portal.appendChild(lintel);

    // Interactive glowing entry membrane & floor pad
    const pad = document.createElement('a-cylinder');
    pad.setAttribute('radius', '1.7');
    pad.setAttribute('height', '0.09');
    pad.setAttribute('position', '0 0.045 0');
    pad.setAttribute('class', 'interactive');
    pad.setAttribute('portal-gate', `stationId: ${spec.id}; triggerRadius: 1.75`);
    pad.setAttribute('interactive-hover', 'scaleBoost: 1.04');
    pad.setAttribute('material', `color: #0f172a; emissive: ${spec.color}; emissiveIntensity: 0.4`);
    portal.appendChild(pad);

    const door = document.createElement('a-plane');
    door.setAttribute('width', '3.4');
    door.setAttribute('height', '3.2');
    door.setAttribute('position', '0 1.7 0');
    door.setAttribute('class', 'interactive');
    door.setAttribute('portal-gate', `stationId: ${spec.id}; triggerRadius: 1.75`);
    door.setAttribute('material', `color: ${spec.color}; opacity: 0.14; transparent: true; side: double; shader: flat`);
    portal.appendChild(door);

    // Live 3D diorama preview inside portal
    portal.appendChild(spec.preview());

    // Floating title & short description
    const numTxt = document.createElement('a-text');
    numTxt.setAttribute('value', spec.num);
    numTxt.setAttribute('position', '0 4.55 0');
    numTxt.setAttribute('align', 'center');
    numTxt.setAttribute('width', '5');
    numTxt.setAttribute('color', spec.color);
    portal.appendChild(numTxt);

    const titleTxt = document.createElement('a-text');
    titleTxt.setAttribute('value', spec.title);
    titleTxt.setAttribute('position', '0 4.18 0');
    titleTxt.setAttribute('align', 'center');
    titleTxt.setAttribute('width', '7.2');
    titleTxt.setAttribute('color', '#f8fafc');
    portal.appendChild(titleTxt);

    const descTxt = document.createElement('a-text');
    descTxt.setAttribute('value', `${spec.desc}\n[Click, Gaze, or Walk In]`);
    descTxt.setAttribute('position', '0 0.55 0.9');
    descTxt.setAttribute('align', 'center');
    descTxt.setAttribute('width', '4.6');
    descTxt.setAttribute('color', '#cbd5e1');
    portal.appendChild(descTxt);

    rootEl.appendChild(portal);
  });

  // Expose helper if needed
  return {
    enter(id) {
      if (onEnterStation) onEnterStation(id);
    }
  };
}
