import {useState} from 'react';
import {ADDR, TXS, LOOP_BENCHMARK, BENCHMARK_STATS, KEEPER_COMPARISON, MULTI_LOOP_RUNS} from '../config/contracts.js';

const CHECKSUM = {
  vault: '0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51',
  callbackProxy: '0xCc780DdE33f56f55dE778D42c930959374a4a068',
  router: '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24',
  demoPool: '0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394',
  brain: '0x72B383108B3EB50EBE0F390818dE72fedb121769',
  system: '0x8888888888888888888888888888888888888888'
};

const txExplorer = (net, hash) =>
  net === 'Reactive' ? `https://reactscan.net/tx/${hash}` : `https://basescan.org/tx/${hash}`;

const addrExplorer = (isReactive, addr) =>
  isReactive ? `https://reactscan.net/address/${addr}` : `https://basescan.org/address/${addr}`;

export default function ProofTable() {
  const [showAllRuns, setShowAllRuns] = useState(true);
  const contracts = [
    { name: 'Vault and executor (Base)', addr: CHECKSUM.vault, isReactive: false },
    { name: 'Callback proxy (Base)', addr: CHECKSUM.callbackProxy, isReactive: false },
    { name: 'Uniswap V2 router (Base)', addr: CHECKSUM.router, isReactive: false },
    { name: 'Demo pool PTRAIL / dUSDC (Base)', addr: CHECKSUM.demoPool, isReactive: false },
    { name: 'Reactive brain (Reactive 1597)', addr: CHECKSUM.brain, isReactive: true }
  ];

  return (
    <div>
      <div className="g3">
        <div className="card">
          <b className="px">{BENCHMARK_STATS.total.p50}.0s p50</b>
          <p className="small">Median end-to-end across {BENCHMARK_STATS.totalLoops} live loops ({BENCHMARK_STATS.total.min}.0s min · {BENCHMARK_STATS.baseBlocks.p50} Base blocks)</p>
        </div>
        <div className="card">
          <b className="px">{BENCHMARK_STATS.totalLoops} / {BENCHMARK_STATS.totalLoops}</b>
          <p className="small">{BENCHMARK_STATS.successRatePct}% Mainnet success · {BENCHMARK_STATS.completedPositions} full 3-stage exits (40/30/30%)</p>
        </div>
        <div className="card">
          <b className="px">4.92x faster</b>
          <p className="small">vs. 12s polling keeper (9.83s p50) · 0.00% protocol fee · 0 keys held</p>
        </div>
      </div>

      <h3 style={{ margin: '28px 0 12px' }}>Contracts</h3>
      <div className="tw">
        <table>
          <tbody>
            {contracts.map(({ name, addr, isReactive }) => (
              <tr key={addr}>
                <td>{name}</td>
                <td className="mono small" style={{ wordBreak: 'break-all' }}>
                  <a
                    href={addrExplorer(isReactive, addr)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'inherit', textDecoration: 'underline' }}
                  >
                    {addr} ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ margin: '28px 0 12px' }}>
        Live On-Chain Broadcast Transactions{' '}
        <span className="small" style={{ fontWeight: 'normal', color: 'var(--mut)' }}>
          (Confirmed on BaseScan &amp; ReactScan)
        </span>
      </h3>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Deployment / Action</th>
              <th>Network</th>
              <th>Action Details</th>
              <th>Block</th>
              <th>Transaction Hash</th>
            </tr>
          </thead>
          <tbody>
            {TXS.map((t) => (
              <tr key={t.hash}>
                <td>{t.n}</td>
                <td><span className="pill" style={{padding:'2px 8px', fontSize:11}}>{t.net}</span></td>
                <td>{t.act}</td>
                <td className="mono small">
                  <a
                    href={t.net === 'Reactive' ? `https://reactscan.net/blocks/${t.block}` : `https://basescan.org/block/${t.block}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{textDecoration: 'underline'}}
                    title="View block on explorer"
                  >
                    #{t.block.toLocaleString()} ↗
                  </a>
                </td>
                <td className="mono small">
                  <a
                    href={txExplorer(t.net, t.hash)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'inherit', textDecoration: 'underline' }}
                  >
                    {t.hash.slice(0, 10)}…{t.hash.slice(-6)} ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ margin: '28px 0 12px' }}>
        Verified Live Cross-Chain Protection Loop (T₀ → T₁ → T₂){' '}
        <span className="small" style={{ fontWeight: 'normal', color: 'var(--mut)' }}>
          (Live Mainnet · 1.00s Measured End-to-End)
        </span>
      </h3>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Phase</th>
              <th>Network</th>
              <th>Action / Event</th>
              <th>Block</th>
              <th>Measured Latency</th>
              <th>Transaction Proof</th>
            </tr>
          </thead>
          <tbody>
            {LOOP_BENCHMARK.map((b, idx) => (
              <tr key={idx}>
                <td>{b.step}</td>
                <td><span className="pill" style={{padding:'2px 8px', fontSize:11}}>{b.net}</span></td>
                <td><code>{b.event}</code></td>
                <td className="mono small">#{b.block.toLocaleString()}</td>
                <td className="mono small" style={{ color: 'var(--accent-pulse, #00f59b)', fontWeight: 'bold' }}>
                  {b.latency}
                </td>
                <td className="mono small">
                  <a
                    href={txExplorer(b.net, b.hash)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'inherit', textDecoration: 'underline' }}
                  >
                    {b.hash.slice(0, 10)}…{b.hash.slice(-6)} ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small" style={{ marginTop: '10px', color: 'var(--mut)' }}>
        ℹ️ <strong>Live Mainnet Latency Proof:</strong> Origin Sync (Block <code>#65057919</code>, UTC <code>1796201959</code>) → Reactive Omni <code>react()</code> (Block <code>#11139326</code>, UTC <code>1796201959</code>, ΔT = 0.00s) → Base Omni Proxy Swap (Block <code>#65057926</code>, UTC <code>1796201960</code>, ΔT = 1.00s total).
      </p>

      <h3 style={{ margin: '28px 0 12px' }}>
        Statistical Distribution &amp; Polling Keeper Benchmark{' '}
        <span className="small" style={{ fontWeight: 'normal', color: 'var(--mut)' }}>
          (N = {BENCHMARK_STATS.totalLoops} Live Mainnet Runs)
        </span>
      </h3>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Metric / Architecture</th>
              <th>Median (p50)</th>
              <th>p95</th>
              <th>Min – Max</th>
              <th>Speedup / Notes</th>
            </tr>
          </thead>
          <tbody>
            {KEEPER_COMPARISON.map((row) => (
              <tr key={row.arch}>
                <td><b>{row.arch}</b></td>
                <td className="mono small" style={row.highlight ? { color: 'var(--accent-pulse, #00f59b)', fontWeight: 'bold' } : undefined}>{row.p50}</td>
                <td className="mono small">{row.p95}</td>
                <td className="mono small">{row.range}</td>
                <td className="small">{row.speedup} · {row.infra}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="row" style={{ margin: '28px 0 12px', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>
          All {MULTI_LOOP_RUNS.length} Live Mainnet Callback Loops{' '}
          <span className="small" style={{ fontWeight: 'normal', color: 'var(--mut)' }}>
            (4 Full 3-Stage Positions · Clickable On-Chain Proofs)
          </span>
        </h3>
        <button
          type="button"
          className="btn sm"
          onClick={() => setShowAllRuns((v) => !v)}
        >
          {showAllRuns ? 'Collapse table' : `Show all ${MULTI_LOOP_RUNS.length} loops`}
        </button>
      </div>
      {showAllRuns && (
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Pos / Stage</th>
                <th>T₀ Origin Sync (Base)</th>
                <th>T₁ Reactive Omni (1597)</th>
                <th>T₂ Callback Swap (Base)</th>
                <th>ΔT Total</th>
                <th>Proceeds</th>
              </tr>
            </thead>
            <tbody>
              {MULTI_LOOP_RUNS.map((r) => (
                <tr key={r.i}>
                  <td className="mono small">{r.i}</td>
                  <td className="mono small">#{r.pos} · S{r.stage} ({r.portion})</td>
                  <td className="mono small">
                    <a href={txExplorer('Base', r.t0Hash)} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>
                      {r.t0Hash.slice(0, 8)}…{r.t0Hash.slice(-4)} ↗
                    </a>
                  </td>
                  <td className="mono small">
                    <a href={txExplorer('Reactive', r.t1Hash)} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>
                      {r.t1Hash.slice(0, 8)}…{r.t1Hash.slice(-4)} ↗
                    </a>
                  </td>
                  <td className="mono small">
                    <a href={txExplorer('Base', r.t2Hash)} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>
                      {r.t2Hash.slice(0, 8)}…{r.t2Hash.slice(-4)} ↗
                    </a>
                  </td>
                  <td className="mono small" style={{ color: 'var(--accent-pulse, #00f59b)', fontWeight: 'bold' }}>
                    {r.totalSec}s ({r.blks} blks)
                  </td>
                  <td className="mono small">{r.proceeds} dUSDC</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
