import {ADDR, TXS, LOOP_BENCHMARK} from '../config/contracts.js';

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
          <b className="px">1.0s</b>
          <p className="small">Live measured Base → Reactive Omni → Base swap (7 Base blocks)</p>
        </div>
        <div className="card">
          <b className="px">0.00%</b>
          <p className="small">PulseTrail fee. Only the 0.30% pool fee and gas apply.</p>
        </div>
        <div className="card">
          <b className="px">0 keys</b>
          <p className="small">Held by PulseTrail. Fully non-custodial.</p>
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
        ℹ️ <strong>Live Mainnet Latency Proof:</strong> Origin Sync (Block <code>#65057919</code>, UTC <code>1796201959</code>) → Reactive Omni <code>react()</code> (Block <code>#11139326</code>, UTC <code>1796201959</code>, ΔT = 0.00s) → Base Omni Proxy Swap (Block <code>#65057926</code>, UTC <code>1796201960</code>, ΔT = 1.00s total). Recorded in <code>deployments/mainnet-loop-proof.json</code> and <code>doc/latency-benchmark.md</code>.
      </p>
    </div>
  );
}
