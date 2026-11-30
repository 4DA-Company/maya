import { Component } from './base.js';

export class Dashboard extends Component {
  constructor() {
    super();
  }

  get factorizer() {
    return this.get('factorizer');
  }

  update(payload) {
    const { id, data } = payload
    switch (id) {
      case 'init': this.render(); break;
      case 'result': this.factorizer.update(data); break;
    }

  }

  render() {
    this.shadowRoot.innerHTML = `
    <div part="container">
      <!--main-factorizer
        id="factorizer"
        exportparts="container: factorizer-container, header, controls, input, mode-group, mode-btn, mode-btn-active, solve-btn, status, result-panel, metric-row, label, value"></main-factorizer-->
        <main-factorizer
          id="factorizer"
          exportparts="container: factorizer-container, header, controls, input-row, input, input-n, deadline-box, deadline-label, input-deadline, mode-group, mode-btn, mode-btn-active, solve-btn, status, status-timeout, result-panel, metric-row, label, value"
        ></main-factorizer>        
    </div>
  `;
    this.listen();
  }

  handleFactorizer() {
    this.factorizer.on = ({ target, action, payload }) => {
      switch (target) {
        case 'b':
          this.on({ action, payload }); // Routes { action: 'factorize', payload: { n, mode } } to backend
          break;
      }
    };
  }

  listen() {
    this.handleFactorizer();
  }
}