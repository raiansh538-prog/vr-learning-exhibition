/**
 * Reusable Animation A-Frame Components
 * Powers planetary axial rotation, orbital revolution around the Sun,
 * and floating motion in the Exhibition Hall and Interaction Zone.
 */

export const ANIM_CLOCK = {
  solarPaused: false,
  solarSpeed: 1.0
};

export function registerAnimationComponents() {
  if (!window.AFRAME) return;

  if (!AFRAME.components['axial-spin']) {
    AFRAME.registerComponent('axial-spin', {
      schema: {
        speed: { type: 'number', default: 24 },
        solarControlled: { type: 'boolean', default: false },
        active: { type: 'boolean', default: true }
      },
      tick(time, delta) {
        if (!delta || !this.data.active) return;
        let mult = 1.0;
        if (this.data.solarControlled) {
          if (ANIM_CLOCK.solarPaused) return;
          mult = ANIM_CLOCK.solarSpeed;
        }
        const deg = (delta / 1000) * this.data.speed * mult;
        this.el.object3D.rotation.y += THREE.MathUtils.degToRad(deg);
      }
    });
  }

  if (!AFRAME.components['orbit-motion']) {
    AFRAME.registerComponent('orbit-motion', {
      schema: {
        speed: { type: 'number', default: 12 },
        active: { type: 'boolean', default: true }
      },
      tick(time, delta) {
        if (!delta || !this.data.active || ANIM_CLOCK.solarPaused) return;
        const deg = (delta / 1000) * this.data.speed * ANIM_CLOCK.solarSpeed;
        this.el.object3D.rotation.y += THREE.MathUtils.degToRad(deg);
      }
    });
  }

  if (!AFRAME.components['float-bob']) {
    AFRAME.registerComponent('float-bob', {
      schema: {
        amplitude: { type: 'number', default: 0.14 },
        speed: { type: 'number', default: 1.6 },
        phase: { type: 'number', default: 0 }
      },
      init() {
        this.baseY = this.el.object3D.position.y;
      },
      tick(time) {
        const t = (time / 1000) * this.data.speed + this.data.phase;
        this.el.object3D.position.y = this.baseY + Math.sin(t) * this.data.amplitude;
      }
    });
  }

  if (!AFRAME.components['face-camera']) {
    AFRAME.registerComponent('face-camera', {
      init() {
        this._camPos = new THREE.Vector3();
      },
      tick() {
        const cam = this.el.sceneEl && this.el.sceneEl.camera;
        if (!cam) return;
        cam.getWorldPosition(this._camPos);
        this.el.object3D.lookAt(this._camPos);
      }
    });
  }
}
