# Testing & Verification Documentation

## Automated End-to-End Verification (`tests/e2e_verify.py`)

An automated end-to-end test suite runs the local `server.py` HTTP server and launches headless Google Chrome via Chrome DevTools Protocol (CDP) to verify:

1. **Global Loading & Asset Integrity**
   - Landing page renders title, subtitle, action buttons, and all 4 station cards.
   - Zero uncaught JavaScript errors or HTTP 404/500 responses across all assets (`aframe.min.js`, PNG artworks, textures, `.glb`/`.gltf` models).
2. **Navigation & Exhibition Hall**
   - Entering the Virtual Exhibition Hall hides landing, renders HUD navbar, builds `#station-hall` with 4 interactive portals.
   - Top navigation pills and keyboard shortcuts switch cleanly between Hall and Stations 1–4.
3. **Station 1 — The Virtual School Gallery**
   - Room, reception desk, 6 artworks, and demo cube build properly.
   - X/Y/Z sliders update `#gal-xyz-cube` 3D position immediately.
   - Asset selector updates `#gal-feature-image` `src`.
   - Clicking an artwork updates the Entity Inspector.
4. **Station 2 — Solar System Walk**
   - Sun and all 8 planets (Mercury–Neptune) render with orbital pivots.
   - Pause/Resume/Faster/Slower/Reset buttons update simulation clock state.
   - Scale Mode toggle and planet sliders update 3D scale and orbital ring radius.
5. **Station 3 — From Tinkercad to VR**
   - All 4 GLB models load cleanly in the viewer and report triangle/mesh counts.
   - Shape Combination Studio adds/modifies primitives and loads House/Spaceship presets.
   - GLTF/GLB Importer loads `sample-robot.gltf` cleanly and rejects invalid files with an error message.
   - Optimisation comparison tab reports triangle counts for `sphere-lowpoly.glb` vs `sphere-highpoly.glb`.
6. **Station 4 — Interaction Zone**
   - Colour cube click changes colour; Grow/Shrink buttons resize `#int-resize-sphere`.
   - Gaze Simulation Mode enables `#gaze-cursor` raycaster.
   - Build Your Own Interaction spawns `#int-custom-object` and updates the JS Code Explorer.
7. **Universal Learning, Presentation & Responsive Mobile**
   - Learn mode tracks explored skills percentage and renders real code blocks.
   - Present mode steps through slides, activates 3D `#presentation-highlight-beacon`, toggles Quick/Visitor views, and opens FAQs.
   - Mobile viewport (`390x844`) shows responsive layout and functional D-pad controls.

## Running the Test Suite

```bash
cd vr-learning-exhibition
python tests/e2e_verify.py
```
