/**
 * Student Presentation Mode Controller
 * Manages guided 9-step walkthroughs, Quick Explanation mode, Visitor View toggle,
 * 3D target highlighting beacon, code reveal, and FAQ accordions.
 */

export class PresentationController {
  constructor({ stationsMeta, onHighlightSelector, onShowCodeModal }) {
    this.meta = stationsMeta;
    this.onHighlightSelector = onHighlightSelector;
    this.onShowCodeModal = onShowCodeModal;
    this.currentStationId = 'hall';
    this.stepIndex = 0;
    this.quickMode = false;
    this.visitorView = false;
    this.beaconEl = null;
  }

  setStation(stationId) {
    this.currentStationId = stationId;
    this.stepIndex = 0;
    this.clearHighlight();
  }

  getSteps() {
    return this.meta[this.currentStationId]?.presentationSteps || [];
  }

  getCurrentStep() {
    const steps = this.getSteps();
    return steps[this.stepIndex] || null;
  }

  nextStep() {
    const steps = this.getSteps();
    if (this.stepIndex < steps.length - 1) {
      this.stepIndex += 1;
      this.highlightCurrentTarget();
    }
  }

  prevStep() {
    if (this.stepIndex > 0) {
      this.stepIndex -= 1;
      this.highlightCurrentTarget();
    }
  }

  restart() {
    this.stepIndex = 0;
    this.highlightCurrentTarget();
  }

  toggleQuickMode() {
    this.quickMode = !this.quickMode;
  }

  toggleVisitorView() {
    this.visitorView = !this.visitorView;
  }

  highlightCurrentTarget() {
    const step = this.getCurrentStep();
    if (!step || !step.highlightTarget) return;
    this.highlightSelector(step.highlightTarget);
  }

  highlightSelector(selector) {
    this.clearHighlight();
    const targetEl = document.querySelector(selector);
    if (!targetEl) return;

    const beacon = document.createElement('a-torus');
    beacon.id = 'presentation-highlight-beacon';
    beacon.setAttribute('radius', '1.15');
    beacon.setAttribute('radius-tubular', '0.035');
    beacon.setAttribute('rotation', '90 0 0');
    beacon.setAttribute('position', '0 0.15 0');
    beacon.setAttribute('material', 'color: #f59e0b; emissive: #f59e0b; emissiveIntensity: 0.9; shader: flat');
    beacon.setAttribute('animation', 'property: scale; from: 0.92 0.92 0.92; to: 1.15 1.15 1.15; dir: alternate; loop: true; dur: 750');
    targetEl.appendChild(beacon);
    this.beaconEl = beacon;

    if (this.onHighlightSelector) {
      this.onHighlightSelector(selector);
    }
  }

  clearHighlight() {
    if (this.beaconEl && this.beaconEl.parentNode) {
      this.beaconEl.parentNode.removeChild(this.beaconEl);
    }
    this.beaconEl = null;
  }

  renderPanel(container, rerenderCallback) {
    const station = this.meta[this.currentStationId];
    if (!station) return;
    const steps = station.presentationSteps;
    const step = steps[this.stepIndex] || steps[0];

    container.innerHTML = '';

    // Presenter Top Controls
    const ctrlSection = document.createElement('div');
    ctrlSection.className = 'panel-section';
    ctrlSection.innerHTML = `
      <div class="pres-step-header">
        <span class="pres-step-pill">Step ${this.stepIndex + 1} / ${steps.length}</span>
        <div class="btn-row" style="flex:0;">
          <button class="btn btn-sm ${this.quickMode ? 'btn-primary' : 'btn-secondary'}" id="pres-quick-btn">
            ${this.quickMode ? 'Quick Mode: ON' : 'Quick Explanation'}
          </button>
          <button class="btn btn-sm ${this.visitorView ? 'btn-accent' : 'btn-secondary'}" id="pres-visitor-btn">
            ${this.visitorView ? 'Show Notes' : 'Visitor View'}
          </button>
        </div>
      </div>
      <h4 style="margin-top:4px;">${step.phase}: ${step.title}</h4>
      <div class="pres-script-box">
        ${
          this.visitorView
            ? `<strong>Visitor Summary:</strong> ${step.quick}`
            : this.quickMode
              ? `<strong>30-Second Script:</strong> ${step.quick}`
              : `<strong>Presenter Speaking Script:</strong> ${step.script}`
        }
      </div>
      <div class="btn-row">
        <button class="btn btn-sm btn-secondary" id="pres-prev-btn" ${this.stepIndex === 0 ? 'disabled' : ''}>← Previous</button>
        <button class="btn btn-sm btn-primary" id="pres-next-btn" ${this.stepIndex === steps.length - 1 ? 'disabled' : ''}>Next Step →</button>
      </div>
      <div class="btn-row">
        <button class="btn btn-sm btn-secondary" id="pres-restart-btn">Restart</button>
        <button class="btn btn-sm btn-accent" id="pres-highlight-btn">Highlight 3D Object</button>
        <button class="btn btn-sm btn-secondary" id="pres-code-btn">Show Technical Code</button>
      </div>
    `;
    container.appendChild(ctrlSection);

    // Quick Skills Guide for Team Members
    if (!this.visitorView) {
      const notesSection = document.createElement('div');
      notesSection.className = 'panel-section';
      notesSection.innerHTML = `
        <h4>Team Member Cheat Sheet</h4>
        <p class="panel-note">Every team member can explain all concepts below using plain visitor language:</p>
        ${station.skillsDetail
          .map(
            (sk) => `
          <details class="faq-item">
            <summary class="faq-q">${sk.label}</summary>
            <div class="faq-a">
              <div><strong>Visitor Explanation:</strong> ${sk.visitorSummary}</div>
              <div style="margin-top:4px;"><strong>Where in Station:</strong> ${sk.whereUsed}</div>
              <div style="margin-top:4px;"><strong>Example:</strong> ${sk.example}</div>
            </div>
          </details>
        `
          )
          .join('')}
      `;
      container.appendChild(notesSection);
    }

    // Visitor FAQ Section (>= 5 questions per station)
    const faqSection = document.createElement('div');
    faqSection.className = 'panel-section';
    faqSection.innerHTML = `
      <h4>Visitor FAQ (${station.faqs.length})</h4>
      ${station.faqs
        .map(
          (f, i) => `
        <details class="faq-item" ${i === 0 ? 'open' : ''}>
          <summary class="faq-q">${f.q}</summary>
          <div class="faq-a">${f.a}</div>
        </details>
      `
        )
        .join('')}
    `;
    container.appendChild(faqSection);

    // Wire events
    ctrlSection.querySelector('#pres-prev-btn').addEventListener('click', () => {
      this.prevStep();
      rerenderCallback();
    });
    ctrlSection.querySelector('#pres-next-btn').addEventListener('click', () => {
      this.nextStep();
      rerenderCallback();
    });
    ctrlSection.querySelector('#pres-restart-btn').addEventListener('click', () => {
      this.restart();
      rerenderCallback();
    });
    ctrlSection.querySelector('#pres-quick-btn').addEventListener('click', () => {
      this.toggleQuickMode();
      rerenderCallback();
    });
    ctrlSection.querySelector('#pres-visitor-btn').addEventListener('click', () => {
      this.toggleVisitorView();
      rerenderCallback();
    });
    ctrlSection.querySelector('#pres-highlight-btn').addEventListener('click', () => {
      this.highlightCurrentTarget();
    });
    ctrlSection.querySelector('#pres-code-btn').addEventListener('click', () => {
      if (this.onShowCodeModal) this.onShowCodeModal(this.currentStationId);
    });
  }
}
