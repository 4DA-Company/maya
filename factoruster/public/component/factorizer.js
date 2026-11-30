import { Component } from './base.js';

export class Factorizer extends Component {
  constructor() {
    super();

    this.state = {
      n: '1000000000102000000002457',
      mode: 'parallel',
      loading: false,
      p: null,
      q: null,
      verified: false,
      workers: null,
      winningWorker: null,
      elapsedMs: null
    };
  }

  update(data) {
    if (!data) return;

    this.state = {
      ...this.state,
      ...data,
      loading: false,
      n: data.n !== undefined ? String(data.n) : this.state.n
    };

    this.render();
  }

  render() {
    const {
      n,
      mode,
      loading,
      p,
      q,
      verified,
      workers,
      winningWorker,
      elapsedMs
    } = this.state;

    const statusMarkup = loading
      ? `<div part="status">Resolving S-Space manifolds...</div>`
      : p !== null
        ? `
          <div part="result-panel">
            <div part="metric-row">
              <span part="label">Mode</span>
              <span part="value">${mode}${workers ? ` (${workers} cores${winningWorker !== undefined && winningWorker !== null ? `, winner #${winningWorker}` : ''})` : ''}</span>
            </div>
            <div part="metric-row">
              <span part="label">Factor P</span>
              <span part="value">${p}</span>
            </div>
            <div part="metric-row">
              <span part="label">Factor Q</span>
              <span part="value">${q}</span>
            </div>
            <div part="metric-row">
              <span part="label">Verified</span>
              <span part="value">${verified ? 'TRUE' : 'FALSE'}</span>
            </div>
            <div part="metric-row">
              <span part="label">Latency</span>
              <span part="value">${elapsedMs} ms</span>
            </div>
          </div>
        `
        : `<div part="status">Ready. Enter semiprime N and select solver topology.</div>`;

    this.shadowRoot.innerHTML = `
      <div part="container">
        <img part="header" src="logo.jpeg">

        <div part="controls">
          <input
            id="n-input"
            part="input"
            type="text"
            inputmode="numeric"
            placeholder="Enter semiprime N..."
            value="${n}"
            ${loading ? 'disabled' : ''}
          />

          <div part="mode-group">
            <button
              id="btn-single"
              part="mode-btn ${mode === 'single' ? 'mode-btn-active' : ''}"
              data-mode="single"
              ${loading ? 'disabled' : ''}
            >SINGLE</button>

            <button
              id="btn-parallel"
              part="mode-btn ${mode === 'parallel' ? 'mode-btn-active' : ''}"
              data-mode="parallel"
              ${loading ? 'disabled' : ''}
            >PARALLEL</button>
          </div>

          <button
            id="solve-btn"
            part="solve-btn"
            ${loading ? 'disabled' : ''}
          >${loading ? 'SOLVING...' : 'FACTORIZE'}</button>
        </div>

        ${statusMarkup}
      </div>
    `;

    this.listen();
  }

  listen() {
    const input = this.shadowRoot.querySelector('#n-input');
    const solveBtn = this.shadowRoot.querySelector('#solve-btn');
    const modeBtns = this.shadowRoot.querySelectorAll('[data-mode]');

    if (input) {
      input.addEventListener('input', (e) => {
        this.state.n = e.target.value.replace(/[^0-9]/g, '');
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') solveBtn?.click();
      });
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.mode = btn.dataset.mode;
        this.render();
      });
    });

    if (solveBtn) {
      solveBtn.addEventListener('click', () => {
        const cleanN = this.state.n.trim();
        if (!cleanN) return;

        this.state.loading = true;
        this.state.p = null;
        this.state.q = null;
        this.state.workers = null;
        this.state.winningWorker = null;
        this.render();

        const payload = { n: cleanN, mode: this.state.mode };
        this.on({ target: 'f', action: 'factorize', payload });
        this.on({ target: 'b', action: 'factorize', payload });
      });
    }
  }
}