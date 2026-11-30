const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const { DualDirectionSATPM } = require('./single');

class LandscapeWorker extends DualDirectionSATPM {
  constructor(targetN, workerId, totalWorkers, rangeType) {
    super(targetN);
    this.workerId = workerId;
    this.totalWorkers = totalWorkers;
    this.rangeType = rangeType;
  }

  applyTopologicalKick(attempt) {
    const numResidues = BigInt(this.validLastDigits.length);
    const bigAttempt = BigInt(attempt);
    const ring = (bigAttempt / numResidues) * BigInt(this.totalWorkers) + BigInt(this.workerId) + 1n;
    const lastDigit = this.validLastDigits[Number(bigAttempt % numResidues)];

    const candidateP = this.rangeType === 'asymmetric'
      ? ring * 10n + lastDigit
      : (this.sqrtN / 10n) * 10n - ring * 10n + lastDigit;

    if (candidateP < 2n || candidateP > this.sqrtN) return;

    const candidateQ = (this.N + (candidateP >> 1n)) / candidateP;
    this.space.setFactor(0, candidateP);
    this.space.setFactor(1, candidateQ);
  }
}

if (!isMainThread) {
  const { targetN, workerId, totalWorkers, rangeType, maxKicks } = workerData;
  const solver = new LandscapeWorker(targetN, workerId, totalWorkers, rangeType);
  const res = solver.factorize(maxKicks);

  parentPort.postMessage(
    res ? { p: res.p.toString(), q: res.q.toString(), workerId } : null
  );
}

function factorizeParallel(targetN, numWorkers = os.cpus().length, maxKicks = 250000) {
  const t0 = performance.now();
  const N = BigInt(targetN);

  return new Promise((resolve) => {
    const workers = [];
    let settled = false;
    let activeWorkers = numWorkers;

    const terminateAll = () => {
      for (const w of workers) w.terminate();
    };

    for (let i = 0; i < numWorkers; i++) {
      const rangeType = i < Math.ceil(numWorkers / 2) ? 'asymmetric' : 'balanced';

      const worker = new Worker(__filename, {
        workerData: {
          targetN: N.toString(),
          workerId: i,
          totalWorkers: numWorkers,
          rangeType,
          maxKicks
        }
      });

      workers.push(worker);

      worker.on('message', (msg) => {
        if (msg && !settled) {
          settled = true;
          terminateAll();
          resolve({
            mode: 'parallel',
            workers: numWorkers,
            winningWorker: msg.workerId,
            n: N.toString(),
            p: msg.p,
            q: msg.q,
            verified: BigInt(msg.p) * BigInt(msg.q) === N,
            elapsedMs: Number((performance.now() - t0).toFixed(3))
          });
        }
      });

      worker.on('error', () => {});

      worker.on('exit', () => {
        activeWorkers--;
        if (activeWorkers === 0 && !settled) {
          settled = true;
          resolve({
            mode: 'parallel',
            workers: numWorkers,
            n: N.toString(),
            p: null,
            q: null,
            verified: false,
            elapsedMs: Number((performance.now() - t0).toFixed(3))
          });
        }
      });
    }
  });
}

module.exports = { factorizeParallel };