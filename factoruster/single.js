const { Xolver } = require('./engine/satpm');

class BigTensor {
  constructor(data, base = 10) {
    this.data = data;
    this.base = base;
  }

  rotate(k) {
    this.data = this.data.map((val, i) => {
      const shift = Array.isArray(k) ? (k[i] || 0) : k;
      return ((val + shift) % this.base + this.base) % this.base;
    });
  }

  normBigInt() {
    let acc = 0n;
    const b = BigInt(this.base);
    for (let i = 0; i < this.data.length; i++) {
      acc = acc * b + BigInt(this.data[i]);
    }
    return acc;
  }
}

class BigManifold {
  constructor(tensor, e0 = 1.0, epsilon = 0n) {
    this.tensor = tensor;
    this.e0 = e0;
    this.epsilon = epsilon;
  }

  shouldHalt(marginalGain) {
    const absGain = marginalGain < 0n ? -marginalGain : marginalGain;
    return absGain <= this.epsilon;
  }

  get configuration() {
    return {
      coordinate: this.tensor.normBigInt(),
      depth: this.tensor.data.length
    };
  }

  rotate(k) {
    this.tensor.rotate(k);
  }
}

class BigFactorizationSpace {
  constructor(targetN, digits) {
    this.N = BigInt(targetN);
    this.digits = digits;
    this.maxVal = 10n ** BigInt(digits) - 1n;

    const sqrtN = BigFactorizationSpace.bigSqrt(this.N);
    const initDigits = sqrtN.toString().padStart(digits, '0').split('').map(Number);

    this._manifolds = [
      new BigManifold(new BigTensor([...initDigits], 10), 1.0, 0n),
      new BigManifold(new BigTensor([...initDigits], 10), 1.0, 0n)
    ];
  }

  static bigSqrt(n) {
    if (n < 2n) return n;
    let x0 = n >> 1n;
    let x1 = (x0 + n / x0) >> 1n;
    while (x1 < x0) {
      x0 = x1;
      x1 = (x0 + n / x0) >> 1n;
    }
    return x0;
  }

  get manifolds() {
    return this._manifolds;
  }

  get factors() {
    return {
      p: this._manifolds[0].configuration.coordinate,
      q: this._manifolds[1].configuration.coordinate
    };
  }

  setFactor(manifoldIndex, bigVal) {
    const clamped = bigVal < 2n ? 2n : (bigVal > this.maxVal ? this.maxVal : bigVal);
    this._manifolds[manifoldIndex].tensor.data = clamped
      .toString()
      .padStart(this.digits, '0')
      .split('')
      .map(Number);
  }

  residual() {
    const { p, q } = this.factors;
    const diff = p * q - this.N;
    return diff < 0n ? -diff : diff;
  }

  stepPLA() {
    let improved = false;
    const startErr = this.residual();
    if (startErr === 0n) return false;

    for (let mIdx = 0; mIdx < this._manifolds.length; mIdx++) {
      const manifold = this._manifolds[mIdx];

      for (let depth = 0; depth < this.digits; depth++) {
        let bestVector = null;
        let minErr = this.residual();

        for (let k = 1; k < 10; k++) {
          const originalData = [...manifold.tensor.data];
          const vec = Array(this.digits).fill(0);
          vec[depth] = k;

          if (depth > 0 && originalData[depth] + k >= 10) {
            vec[depth - 1] = 1;
          }

          manifold.rotate(vec);
          const testErr = this.residual();
          if (testErr < minErr) {
            minErr = testErr;
            bestVector = vec;
          }
          manifold.tensor.data = originalData;
        }

        if (bestVector) {
          manifold.rotate(bestVector);
          improved = true;
        }
      }
    }

    const marginalGain = startErr - this.residual();
    return improved && !this._manifolds[0].shouldHalt(marginalGain);
  }
}

class DualDirectionSATPM extends Xolver {
  constructor(targetN) {
    super();
    this.N = BigInt(targetN);
    const digits = Math.max(2, Math.ceil(this.N.toString().length));
    this.space = new BigFactorizationSpace(this.N, digits);
    this.sqrtN = BigFactorizationSpace.bigSqrt(this.N);

    const mod10 = Number(this.N % 10n);
    this.validLastDigits = [];
    for (let a = 1; a <= 9; a++) {
      if (mod10 % 2 !== 0 && a % 2 === 0) continue;
      if (mod10 % 5 !== 0 && a === 5) continue;
      this.validLastDigits.push(BigInt(a));
    }
  }

  analyze() {
    const { p, q } = this.space.factors;
    return p > 1n && q > 1n && p * q === this.N;
  }

  applyTopologicalKick(attempt) {
    const numResidues = BigInt(this.validLastDigits.length);
    const bigAttempt = BigInt(attempt);
    const lastDigit = this.validLastDigits[Number(bigAttempt % numResidues)];

    let candidateP;
    if (attempt % 2 === 0) {
      const ring = (bigAttempt / 2n) / numResidues + 1n;
      candidateP = ring * 10n + lastDigit;
    } else {
      const ring = ((bigAttempt - 1n) / 2n) / numResidues + 1n;
      candidateP = (this.sqrtN / 10n) * 10n - ring * 10n + lastDigit;
    }

    if (candidateP < 2n || candidateP > this.sqrtN) return;

    const candidateQ = (this.N + (candidateP >> 1n)) / candidateP;
    this.space.setFactor(0, candidateP);
    this.space.setFactor(1, candidateQ);
  }

  factorize(maxKicks = 250000) {
    for (let kick = 0; kick < maxKicks; kick++) {
      while (this.space.stepPLA()) {
        if (this.solve().assignment) return this.space.factors;
      }
      if (this.solve().assignment) return this.space.factors;
      this.applyTopologicalKick(kick);
    }
    return null;
  }
}

function factorizeSingle(targetN, maxKicks = 250000) {
  const t0 = performance.now();
  const N = BigInt(targetN);
  const res = new DualDirectionSATPM(N).factorize(maxKicks);
  const elapsedMs = Number((performance.now() - t0).toFixed(3));

  return {
    mode: 'single',
    n: N.toString(),
    p: res ? res.p.toString() : null,
    q: res ? res.q.toString() : null,
    verified: res ? res.p * res.q === N : false,
    elapsedMs
  };
}

module.exports = { DualDirectionSATPM, factorizeSingle };