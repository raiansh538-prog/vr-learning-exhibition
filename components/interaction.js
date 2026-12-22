/**
 * Reusable Interaction A-Frame Components
 * Handles cursor/gaze progress ring, hover highlights, interactive lab objects,
 * and Station 3 turntable model inspection.
 */

const LAB_PALETTE = ['#3b82f6', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];

export function registerInteractionComponents(onLabEvent) {
  if (!window.AFRAME) return;

  if (!AFRAME.components['gaze-cursor-feedback']) {
    AFRAME.registerComponent('gaze-cursor-feedback', {
      init() {
        this.isFusing = false;
        this.fuseStart = 0;
        this.fuseDuration = 1300;
        this.progressRing = document.createElement('a-ring');
        this.progressRing.setAttribute('radius-inner', '0.024');
        this.progressRing.setAttribute('radius-outer', '0.034');
        this.progressRing.setAttribute('theta-start', '90');
        this.progressRing.setAttribute('theta-length', '0');
        this.progressRing.setAttribute('material', 'color: #f59e0b; shader: flat; side: double; opacity: 0.95');
        this.progressRing.setAttribute('visible', 'false');
        this.el.appendChild(this.progressRing);

        this.el.addEventListener('fusing', (evt) => {
          const cursorData = this.el.getAttribute('cursor');
          this.fuseDuration = (cursorData && cursorData.fuseTimeout) || 1300;
          this.fuseStart = performance.now();
          this.isFusing = true;
          this.progressRing.setAttribute('visible', 'true');
          this.el.setAttribute('material', 'color', '#f59e0b');
          if (onLabEvent) {
            const targetId = evt.detail?.intersectedEl?.id || 'object';
            onLabEvent('gazeenter', targetId, 'Gaze fuse started (1.3s)');
          }
        });

        const stopFuse = (evtName) => (evt) => {
          this.isFusing = false;
          this.progressRing.setAttribute('theta-length', 0);
          this.progressRing.setAttribute('visible', 'false');
          this.el.setAttribute('material', 'color', '#06b6d4');
          if (onLabEvent && evtName === 'mouseleave') {
            const targetId = evt.detail?.intersectedEl?.id || 'object';
            onLabEvent('gazeleave', targetId, 'Gaze left target');
          }
        };

        this.el.addEventListener('mouseleave', stopFuse('mouseleave'));
        this.el.addEventListener('click', stopFuse('click'));
      },
      tick() {
        if (!this.isFusing) return;
        const elapsed = performance.now() - this.fuseStart;
        const ratio = Math.min(1, elapsed / this.fuseDuration);
        this.progressRing.setAttribute('theta-length', ratio * 360);
      }
    });
  }

  if (!AFRAME.components['interactive-hover']) {
    AFRAME.registerComponent('interactive-hover', {
      schema: {
        scaleBoost: { type: 'number', default: 1.07 }
      },
      init() {
        this._origScale = null;
        this.el.addEventListener('mouseenter', () => {
          if (!this._origScale) {
            const s = this.el.getAttribute('scale') || { x: 1, y: 1, z: 1 };
            this._origScale = { x: s.x, y: s.y, z: s.z };
          }
          const b = this.data.scaleBoost;
          this.el.setAttribute('scale', {
            x: this._origScale.x * b,
            y: this._origScale.y * b,
            z: this._origScale.z * b
          });
        });
        this.el.addEventListener('mouseleave', () => {
          if (this._origScale) {
            this.el.setAttribute('scale', this._origScale);
          }
        });
      }
    });
  }

  if (!AFRAME.components['interactive-lab-object']) {
    AFRAME.registerComponent('interactive-lab-object', {
      schema: {
        eventType: { type: 'string', default: 'click' },
        action: { type: 'string', default: 'cycle-color' },
        label: { type: 'string', default: 'Lab Object' },
        targetSelector: { type: 'string', default: '' },
        scaleStep: { type: 'number', default: 0.2 }
      },
      init() {
        this.colorIndex = 0;
        this.isSpinning = false;
        this.baseY = this.el.object3D.position.y;

        const runAction = (triggerName) => {
          const target = this.data.targetSelector
            ? document.querySelector(this.data.targetSelector)
            : this.el;
          if (!target) return;

          const act = this.data.action;
          let detail = '';

          if (act === 'cycle-color') {
            this.colorIndex = (this.colorIndex + 1) % LAB_PALETTE.length;
            const col = LAB_PALETTE[this.colorIndex];
            target.setAttribute('material', 'color', col);
            detail = `Changed colour to ${col}`;
          } else if (act === 'grow') {
            const s = target.getAttribute('scale') || { x: 1, y: 1, z: 1 };
            const next = Math.min(2.4, +(s.x + this.data.scaleStep).toFixed(2));
            target.setAttribute('scale', { x: next, y: next, z: next });
            detail = `Scaled up to ${next}x`;
          } else if (act === 'shrink') {
            const s = target.getAttribute('scale') || { x: 1, y: 1, z: 1 };
            const next = Math.max(0.4, +(s.x - this.data.scaleStep).toFixed(2));
            target.setAttribute('scale', { x: next, y: next, z: next });
            detail = `Scaled down to ${next}x`;
          } else if (act === 'toggle-spin') {
            this.isSpinning = !this.isSpinning;
            target.setAttribute('axial-spin', { speed: 75, active: this.isSpinning });
            detail = this.isSpinning ? 'Spinning started' : 'Spinning paused';
          } else if (act === 'pulse-jump') {
            const currentY = target.object3D.position.y;
            target.object3D.position.y = currentY > this.baseY + 0.2 ? this.baseY : this.baseY + 0.55;
            detail = `Height toggled to ${target.object3D.position.y.toFixed(2)}m`;
          } else if (act === 'event-demo') {
            this.colorIndex = (this.colorIndex + 1) % LAB_PALETTE.length;
            target.setAttribute('material', 'color', LAB_PALETTE[this.colorIndex]);
            detail = `Event "${triggerName}" triggered response`;
          }

          if (onLabEvent) {
            onLabEvent(triggerName, this.el.id || this.data.label, detail);
          }
        };

        this.el.addEventListener('mouseenter', () => {
          this.el.setAttribute('material', 'emissiveIntensity', 0.45);
          if (this.data.eventType === 'mouseenter' || this.data.eventType === 'hover') {
            runAction('mouseenter');
          } else if (onLabEvent) {
            onLabEvent('mouseenter', this.el.id || this.data.label, 'Pointer/Gaze entered');
          }
        });

        this.el.addEventListener('mouseleave', () => {
          this.el.setAttribute('material', 'emissiveIntensity', 0.15);
          if (this.data.eventType === 'mouseleave') {
            runAction('mouseleave');
          } else if (onLabEvent) {
            onLabEvent('mouseleave', this.el.id || this.data.label, 'Pointer/Gaze exited');
          }
        });

        this.el.addEventListener('click', () => {
          if (this.data.eventType === 'click' || this.data.eventType === 'gaze') {
            runAction(this.data.eventType);
          }
        });
      }
    });
  }
}

export function setGazeMode(enabled) {
  const mouseCursor = document.getElementById('mouse-cursor');
  const gazeCursor = document.getElementById('gaze-cursor');
  if (!mouseCursor || !gazeCursor) return;

  if (enabled) {
    mouseCursor.setAttribute('raycaster', 'objects: .interactive; far: 35; enabled: false');
    gazeCursor.setAttribute('visible', 'true');
    gazeCursor.setAttribute('raycaster', 'objects: .interactive; far: 35; enabled: true');
  } else {
    gazeCursor.setAttribute('raycaster', 'objects: .interactive; far: 35; enabled: false');
    gazeCursor.setAttribute('visible', 'false');
    mouseCursor.setAttribute('raycaster', 'objects: .interactive; far: 35; enabled: true');
  }
}
