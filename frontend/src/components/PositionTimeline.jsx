import {useMemo, useState} from 'react';
import {usePositionTimeline} from '../hooks/usePositionTimeline.js';
import {ADDR} from '../config/contracts.js';

const formatTs = unixSec => {
  if (!unixSec || unixSec <= 0) return 'Pending timestamp';
  return new Date(unixSec * 1000).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const shortHash = h => (h ? `${h.slice(0, 8)}…${h.slice(-6)}` : '');

export default function PositionTimeline({
  posId,
  position,
  symbolIn,
  symbolOut,
  decimalsIn,
  decimalsOut
}) {
  const [showVerbose, setShowVerbose] = useState(false);
  const [order, setOrder] = useState('asc'); // 'asc' (Chronological) | 'desc' (Latest first)

  const {events, verboseCount, loading, fromCache, reactiveNote, refresh} = usePositionTimeline({
    posId,
    position,
    symbolIn,
    symbolOut,
    decimalsIn,
    decimalsOut,
    includeVerbose: showVerbose
  });

  const orderedEvents = useMemo(
    () => (order === 'desc' ? [...events].reverse() : events),
    [events, order]
  );

  return (
    <section className="card timeline-card" aria-label="Position execution and audit timeline">
      <div className="timeline-header">
        <div className="timeline-title-wrap">
          <h3 className="timeline-heading">Execution &amp; Audit Timeline</h3>
          <div className="timeline-sub mono">
            <span>Cross-chain lifecycle · Base 8453 ↔ Reactive 1597</span>
            {fromCache && <span className="timeline-cache-pill">Cached</span>}
          </div>
        </div>

        <div className="timeline-controls">
          <label className="timeline-toggle mono" title="Include HighWaterMarkUpdated and VolatilityUpdated events">
            <input
              type="checkbox"
              checked={showVerbose}
              onChange={e => setShowVerbose(e.target.checked)}
            />
            <span>
              Show HWM &amp; Volatility ticks{verboseCount > 0 ? ` (${verboseCount})` : ''}
            </span>
          </label>

          <button
            type="button"
            className="timeline-ctrl-btn mono"
            onClick={() => setOrder(o => (o === 'asc' ? 'desc' : 'asc'))}
            title="Toggle chronological order"
          >
            {order === 'asc' ? '↑ Chronological' : '↓ Latest first'}
          </button>

          <button
            type="button"
            className="timeline-ctrl-btn mono"
            onClick={refresh}
            disabled={loading}
            title="Re-scan Base and Reactive logs"
          >
            {loading ? 'Syncing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {reactiveNote && (
        <div className="timeline-note mono">
          <span>ℹ {reactiveNote}</span>
          <a
            href={`https://reactscan.net/address/${ADDR.brain}`}
            target="_blank"
            rel="noreferrer"
            className="timeline-note-link"
          >
            Open ReactScan ↗
          </a>
        </div>
      )}

      {loading && orderedEvents.length === 0 ? (
        <div className="timeline-skeleton-list" aria-busy="true" aria-label="Loading timeline events">
          {[0, 1, 2].map(i => (
            <div key={i} className="timeline-skeleton-row">
              <div className="timeline-skel-bar short" />
              <div className="timeline-skel-bar long" />
            </div>
          ))}
        </div>
      ) : orderedEvents.length === 0 ? (
        <div className="timeline-empty mono">
          No on-chain lifecycle events indexed in the scanned block window yet. Click <b>Refresh</b> to re-query.
        </div>
      ) : (
        <ol className="timeline-rail">
          {orderedEvents.map(ev => (
            <li key={ev.uid} className={`timeline-node tone-${ev.tone}`}>
              <span className={`timeline-dot tone-${ev.tone}`} aria-hidden="true" />
              <div className="timeline-item-card">
                <div className="timeline-item-top">
                  <div className="timeline-item-badges">
                    <span className={`timeline-chain-pill chain-${ev.chain} mono`}>
                      {ev.chainLabel}
                    </span>
                    <span className="timeline-event-tag mono">{ev.eventName}</span>
                    {ev.latencySec != null && (
                      <span className="timeline-latency-pill mono" title="Measured cross-chain callback latency">
                        ΔT = {ev.latencySec}s
                      </span>
                    )}
                    {ev.fromVaultState && (
                      <span className="timeline-state-pill mono" title="Derived from on-chain vault storage">
                        Vault State
                      </span>
                    )}
                  </div>
                  <time className="timeline-time mono">{formatTs(ev.timestamp)}</time>
                </div>

                <h4 className="timeline-item-title">{ev.title}</h4>
                <p className="timeline-item-desc mono">{ev.description}</p>

                <div className="timeline-item-footer mono">
                  <span>
                    {ev.blockNumber ? `Block #${ev.blockNumber}` : 'On-chain storage record'}
                  </span>
                  {ev.explorerUrl ? (
                    <a
                      href={ev.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="timeline-tx-link"
                    >
                      {ev.chain === 'base' ? 'BaseScan' : 'ReactScan'} ({shortHash(ev.txHash)}) ↗
                    </a>
                  ) : (
                    <a
                      href={`https://basescan.org/address/${ADDR.vault}`}
                      target="_blank"
                      rel="noreferrer"
                      className="timeline-tx-link"
                    >
                      View Vault on BaseScan ↗
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
