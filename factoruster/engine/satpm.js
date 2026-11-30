const {Solver} = require('./saturn')

class Xolver extends Solver {
    constructor() {
        super()
    }

    get cnf() {
        return [[1]];
    }

    get prosthesis(){
        return {
            1: (assignment) => this.analyze(assignment, 1.0)
        }
    }

    analyze(...param) { return true }

    solve(assignment = {}) {
        return super.solve(assignment)
    }
}

module.exports = { Xolver }