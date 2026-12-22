/**
 * Reusable Navigation & Portal A-Frame Components
 * Supports desktop WASD/Arrows, mobile on-screen D-pad, VR thumbsticks,
 * click/gaze portals, and proximity walk-in portal triggers.
 */

export const NAV_INPUT = {
  forward: 0,
  strafe: 0,
  bounds: 22
};

export function registerNavigationComponents(onNavigateStation) {
  if (!window.AFRAME) return;

  if (!AFRAME.components['exhibition-player']) {
    AFRAME.registerComponent('exhibition-player', {
      schema: {
        speed: { type: 'number', default: 5.0 },
        bounds: { type: 'number', default: 22 }
      },
      init() {
        this.keys = {};
        this.vrAxis = { x: 0, y: 0 };
        this.camEl = this.el.querySelector('[camera], a-camera');
        this._dir = new THREE.Vector3();
        this._right = new THREE.Vector3();
        this._up = new THREE.Vector3(0, 1, 0);

        this._onKeyDown = (e) => {
          if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
          this.keys[e.code] = true;
        };
        this._onKeyUp = (e) => {
          this.keys[e.code] = false;
        };
        this._onThumbstick = (e) => {
          if (e.detail) {
            this.vrAxis.x = e.detail.x || 0;
            this.vrAxis.y = e.detail.y || 0;
          }
        };

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        this.el.addEventListener('thumbstickmoved', this._onThumbstick);
      },
      remove() {
        window.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('keyup', this._onKeyUp);
        this.el.removeEventListener('thumbstickmoved', this._onThumbstick);
      },
      tick(time, delta) {
        if (!delta) return;
        const dt = Math.min(delta / 1000, 0.1);

        let fwd = NAV_INPUT.forward;
        let str = NAV_INPUT.strafe;

        if (this.keys['KeyW'] || this.keys['ArrowUp']) fwd += 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) fwd -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) str += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) str -= 1;

        if (Math.abs(this.vrAxis.y) > 0.15) fwd -= this.vrAxis.y;
        if (Math.abs(this.vrAxis.x) > 0.15) str += this.vrAxis.x;

        if (fwd === 0 && str === 0) return;

        const camObj = this.camEl ? this.camEl.object3D : this.el.object3D;
        camObj.getWorldDirection(this._dir);
        this._dir.y = 0;
        if (this._dir.lengthSq() > 0.0001) {
          this._dir.normalize();
          // Three.js camera looks down -Z locally; getWorldDirection points forward in world space for A-Frame camera
          // Note: In Three.js Camera, getWorldDirection returns -Z world vector. Verify orientation:
        } else {
          this._dir.set(0, 0, -1);
        }
        this._right.crossVectors(this._dir, this._up).normalize();

        const moveDist = this.data.speed * dt;
        const pos = this.el.object3D.position;
        pos.addScaledVector(this._dir, fwd * moveDist);
        pos.addScaledVector(this._right, str * moveDist);

        const limit = NAV_INPUT.bounds || this.data.bounds;
        pos.x = Math.max(-limit, Math.min(limit, pos.x));
        pos.z = Math.max(-limit, Math.min(limit, pos.z));
      }
    });
  }

  if (!AFRAME.components['portal-gate']) {
    AFRAME.registerComponent('portal-gate', {
      schema: {
        stationId: { type: 'string', default: 'hall' },
        triggerRadius: { type: 'number', default: 1.65 }
      },
      init() {
        this._cooldownUntil = 0;
        this._rigPos = new THREE.Vector3();
        this._portalPos = new THREE.Vector3();

        this.el.addEventListener('click', () => {
          if (Date.now() < this._cooldownUntil) return;
          this._cooldownUntil = Date.now() + 1200;
          onNavigateStation(this.data.stationId);
        });
      },
      tick() {
        if (!this.el.object3D.visible) return;
        // Walk-in trigger only if parent station is currently visible
        let p = this.el.parentEl;
        while (p && p.tagName !== 'A-SCENE') {
          if (p.object3D && p.object3D.visible === false) return;
          p = p.parentEl;
        }
        const rig = document.getElementById('player-rig');
        if (!rig || Date.now() < this._cooldownUntil) return;

        rig.object3D.getWorldPosition(this._rigPos);
        this.el.object3D.getWorldPosition(this._portalPos);
        const dx = this._rigPos.x - this._portalPos.x;
        const dz = this._rigPos.z - this._portalPos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < this.data.triggerRadius) {
          this._cooldownUntil = Date.now() + 2500;
          onNavigateStation(this.data.stationId);
        }
      }
    });
  }
}
