/**
 * saturn.js: Context-Aware SAT Solver
 */

class Builder{
    static  makeTree(cnfArray){
  // If the input is empty, it's technically vacuously true (an empty AND)
  if (!cnfArray || cnfArray.length === 0) {
    return { type: 'AND', children: [] };
  }

  const clauses = cnfArray.map(clause => {
    // If a clause has only one literal, we can skip the OR node for efficiency
    if (clause.length === 1) {
      return { type: 'LIT', value: clause[0] };
    }

    // Otherwise, a clause is an OR of literals
    return {
      type: 'OR',
      children: clause.map(lit => ({ type: 'LIT', value: lit }))
    };
  });

  // The top level is always the conjunction (AND) of those clauses
  return {
    type: 'AND',
    children: clauses
  };
}

}

class Solver {
  constructor() {
    this.tree = this.build();
  }

  get prosthesis() { return {}}
  get cnf() { return [[1]]}

  build(){
    return Builder.makeTree(this.cnf)
  }

  // Standard solve: Recursive backtracking [cite: 70, 71]
  solve(assignment = {}) {
    return this._fsolve(this.tree, assignment, this.prosthesis);
  }

  _fsolve(node, assignment, prosthesis = {}) {
    if (node.type === 'LIT') {
      const varId = Math.abs(node.value);
      const isPositive = node.value > 0;

      // Check against Prosthesis (Functional Context) [cite: 54, 77]
      if (varId in prosthesis) {
        const functionalValue = prosthesis[varId](assignment);
        return functionalValue === isPositive 
          ? { assignment: { ...assignment, [varId]: isPositive }, conflict: null }
          : { assignment: null, conflict: { varId, type: 'FUNCTIONAL' } };
      }

      // Standard logical check [cite: 72]
      if (varId in assignment && assignment[varId] !== isPositive) {
        return { assignment: null, conflict: { varId, type: 'LOGICAL' } };
      }
      return { assignment: { ...assignment, [varId]: isPositive }, conflict: null };
    }

    if (node.type === 'AND') {
      let currentPath = { ...assignment };
      for (const child of node.children) {
        const result = this._fsolve(child, currentPath, prosthesis);
        if (!result.assignment) return result;
        currentPath = result.assignment;
      }
      return { assignment: currentPath, conflict: null };
    }

    if (node.type === 'OR') {
      for (const child of node.children) {
        const result = this._fsolve(child, assignment, prosthesis);
        if (result.assignment) return result;
      }
      return { assignment: null, conflict: { error: "OR_EXHAUSTED" } };
    }
  }
}

module.exports = { Solver, Builder };