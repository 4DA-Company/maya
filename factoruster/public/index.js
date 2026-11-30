document.state = {
    dashboard: {},
    factorizer: {},
}

import { Dashboard } from './component/dashboard.js';
import { Factorizer } from './component/factorizer.js';
import { Lobby } from './component/lobby.js';

customElements.define('main-dashboard', Dashboard);
customElements.define('main-factorizer', Factorizer);
customElements.define('main-lobby', Lobby)

import { Proxy } from "./backfront.js";

new  Proxy()