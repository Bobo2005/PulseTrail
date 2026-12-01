import {useEffect, useMemo, useState} from 'react';
import {useAccount, useConfig, useWriteContract} from 'wagmi';
import {waitForTransactionReceipt} from 'wagmi/actions';
import {ConnectButton} from '@rainbow-me/rainbowkit';
import {ADDR, BASE_ID, CALLBACK_ABI} from '../config/contracts.js';
import {usePositionHistory} from '../hooks/usePositionHistory.js';
import LadderStepper from './LadderStepper.jsx';

const FarcasterIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.24.24H5.76A5.76 5.76 0 0 0 0 6v12a5.76 5.76 0 0 0 5.76 5.76h12.48A5.76 5.76 0 0 0 24 18V6A5.76 5.76 0 0 0 18.24.24m.816 17.16h-2.136v-6.792c0-1.008-.432-1.584-1.392-1.584-.96 0-1.488.576-1.488 1.584v6.792h-2.136v-6.792c0-1.008-.432-1.584-1.392-1.584-.96 0-1.488.576-1.488 1.584v6.792H6.936V8.16h2.136v1.176c.48-.84 1.344-1.32 2.376-1.32 1.152 0 1.968.576 2.376 1.512.504-.936 1.416-1.512 2.544-1.512 1.632 0 2.688 1.056 2.688 2.856z"/>
  </svg>
);

const XIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

function ShareShieldedPosition({shareText}) {
  const [copied, setCopied] = useState(false);

  const warpcastUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(shareText)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="share-bar">
      <div className="share-bar-title">
        <span>Share Shielded Position</span>
        <span style={{fontSize: 10, textTransform: 'none', opacity: 0.8}}>1-Click Viral</span>
      </div>
      <a
        href={warpcastUrl}
        target="_blank"
        rel="noreferrer"
        className="share-btn farcaster"
        title="Share on Farcaster (Warpcast)"
        onClick={e => e.stopPropagation()}
      >
        <FarcasterIcon />
        <span>Farcaster</span>
      </a>
      <a
        href={twitterUrl}
        target="_blank"
        rel="noreferrer"
        className="share-btn twitter"
        title="Share on Twitter / X"
        onClick={e => e.stopPropagation()}
      >
        <XIcon />
        <span>Twitter / X</span>
      </a>
      <button
        type="button"
        className={`share-btn copy ${copied ? 'copied' : ''}`}
        onClick={e => {
          e.stopPropagation();
          handleCopy();
        }}
        title="Copy proof text to clipboard"
      >
        {copied ? '✓ Copied!' : '📋 Copy'}
      </button>
    </div>
  );
}

function WalletSummaryStrip({summary}) {
  const bankedText =
    summary.bankedByToken.length > 0
      ? summary.bankedByToken.map(b => `${b.formatted} ${b.symbol}`).join(' · ')
      : '0 USDC';

  return (
    <div className="hist-summary" aria-label="Wallet position summary">
      <div className="hist-stat-card">
        <span className="hist-stat-label">Total Positions</span>
        <strong className="hist-stat-val mono">{summary.total}</strong>
        <span className="hist-stat-sub mono">{summary.historical} in history</span>
      </div>
      <div className="hist-stat-card tone-protecting">
        <span className="hist-stat-label">Currently Protecting</span>
        <strong className="hist-stat-val mono">{summary.protecting}</strong>
        <span className="hist-stat-sub mono">Live on Base 8453</span>
      </div>
      <div className="hist-stat-card tone-secured">
        <span className="hist-stat-label">All Secured</span>
        <strong className="hist-stat-val mono">{summary.secured}</strong>
        <span className="hist-stat-sub mono">
          {summary.cancelled} cancelled · {summary.failed} failed
        </span>
      </div>
      <div className="hist-stat-card tone-banked">
        <span className="hist-stat-label">Total Banked</span>
        <strong className="hist-stat-val mono hist-stat-banked" title={bankedText}>
          {bankedText}
        </strong>
        <span className="hist-stat-sub mono">Realized swap proceeds</span>
      </div>
    </div>
  );
}

function PositionCard({item, cancellingId, onCancel, onInspect}) {
  const {
    id,
    idStr,
    raw: p,
    status,
    statusLabel,
    statusKey,
    isActive,
    symbolIn,
    symbolOut,
    initialFormatted,
    remainingFormatted,
    proceedsFormatted,
    entryPriceFormatted,
    activationPriceFormatted,
    percentRemaining,
    percentSold,
    activationPct,
    currentStage,
    stageLabel,
    createdLabel
  } = item;

  const isCancelling = cancellingId === idStr;
  const canWithdraw = isActive || (status === 3 && (p.remainingBalance || 0n) > 0n);

  const shareText = isActive
    ? `🛡️ Just secured ${initialFormatted} $${symbolIn} with an autonomous volatility-adaptive trailing stop on @base powered by @reactive_net. Non-custodial, 0 private keys shared. #PulseTrail #ReactiveOmni`
    : status === 1
      ? `✅ PulseTrail locked in ${proceedsFormatted} ${symbolOut} from ${initialFormatted} $${symbolIn} automatically on @base via @reactive_net (${stageLabel}). #PulseTrail #ReactiveOmni`
      : `🛡️ Tracked ${initialFormatted} $${symbolIn} with PulseTrail autonomous trailing stops on @base powered by @reactive_net. #PulseTrail #ReactiveOmni`;

  return (
    <div
      className={`card pos-card-clickable pos-card-${statusKey}`}
      role="button"
      tabIndex={0}
      onClick={() => onInspect(id)}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInspect(id);
        }
      }}
      title="Click to inspect live Reactive Brain telemetry & history"
    >
      <div className="row pos-card-head">
        <div className="pos-card-title-group">
          <b className="pos-card-symbol">
            {symbolIn} <span className="pos-card-id mono">#{idStr}</span>
          </b>
          <span className="pos-card-date mono" title="Position created timestamp">
            {createdLabel}
          </span>
        </div>
        <span className={`pill pill-${statusKey}`}>
          {isActive && <span className="dot" />}
          {statusLabel}
        </span>
      </div>

      <div className="row pos-meta-row small mono">
        <span>
          {isActive ? 'Protecting' : 'Locked'} {initialFormatted} {symbolIn}
          {isActive ? ` · ${percentRemaining}% held` : ` · ${percentSold}% exited`}
        </span>
        <span className="pos-stage-chip">{stageLabel}</span>
      </div>

      <div className="row pos-stats-row mono" style={{fontSize: 13, marginTop: 6}}>
        <span>
          Entry: <b>{entryPriceFormatted}</b>
        </span>
        <span>
          Target: <b>{activationPriceFormatted}</b> (+{activationPct}%)
        </span>
      </div>

      {status === 1 && (
        <div className="pos-outcome pos-outcome-secured mono">
          <span>✓ Fully exited ({stageLabel})</span>
          <b>
            {proceedsFormatted} {symbolOut} banked
          </b>
        </div>
      )}

      {status === 2 && (
        <div className="pos-outcome pos-outcome-cancelled mono">
          <span>↩ Cancelled &amp; tokens withdrawn</span>
          {p.totalProceeds > 0n && (
            <b>
              {proceedsFormatted} {symbolOut} banked prior
            </b>
          )}
        </div>
      )}

      {status === 3 && (
        <div className="pos-outcome pos-outcome-failed mono">
          <span>⚠ Swap reverted safely (slippage / token guard)</span>
          <span>
            {remainingFormatted} {symbolIn} still in escrow
          </span>
        </div>
      )}

      <div className="row" style={{margin: '10px 0 8px'}}>
        <p className="mono" style={{fontWeight: 700, margin: 0}}>
          Banked: {proceedsFormatted} {symbolOut}
        </p>
        <span className="pos-inspect-link mono">Inspect telemetry →</span>
      </div>

      <LadderStepper stage={currentStage} done={status === 1} act={activationPct / 100} />

      {canWithdraw && (
        <div className="acts" style={{marginTop: 12}}>
          <button
            type="button"
            className={`btn sm${status === 3 ? ' red' : ''}`}
            disabled={isCancelling}
            onClick={e => {
              e.stopPropagation();
              onCancel(id);
            }}
          >
            {isCancelling
              ? 'Withdrawing…'
              : status === 3
                ? 'Withdraw remaining tokens'
                : 'Cancel and withdraw tokens'}
          </button>
        </div>
      )}

      <ShareShieldedPosition shareText={shareText} />
    </div>
  );
}

export default function PositionInspector({go, defaultTab = 'all'}) {
  const {address, isConnected} = useAccount();
  const wc = useConfig();
  const {writeContractAsync} = useWriteContract();
  const {positions, summary, isLoading, refetch, exportCsv} = usePositionHistory(address);

  const [tab, setTab] = useState(defaultTab); // 'all' | 'active' | 'history'
  const [historyStatus, setHistoryStatus] = useState('all'); // 'all' | 'secured' | 'cancelled' | 'failed'
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'banked'
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  async function cancel(id) {
    const idStr = String(id);
    try {
      setCancellingId(idStr);
      const h = await writeContractAsync({
        chainId: BASE_ID,
        address: ADDR.vault,
        abi: CALLBACK_ABI,
        functionName: 'cancelPosition',
        args: [id]
      });
      await waitForTransactionReceipt(wc, {hash: h});
      refetch();
    } finally {
      setCancellingId(null);
    }
  }

  const filteredPositions = useMemo(() => {
    let list = positions;
    if (tab === 'active') {
      list = list.filter(p => p.isActive);
    } else if (tab === 'history') {
      list = list.filter(p => p.isHistorical);
      if (historyStatus !== 'all') {
        list = list.filter(p => p.statusKey === historyStatus);
      }
    }

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => b.createdAt - a.createdAt || Number(b.id - a.id));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => a.createdAt - b.createdAt || Number(a.id - b.id));
    } else if (sortBy === 'banked') {
      sorted.sort((a, b) => b.proceedsNumber - a.proceedsNumber || b.createdAt - a.createdAt);
    }
    return sorted;
  }, [positions, tab, historyStatus, sortBy]);

  if (!isConnected) {
    return (
      <div className="card empty">
        <h3>Connect your wallet to see your protections &amp; history</h3>
        <ConnectButton />
      </div>
    );
  }

  if (isLoading) {
    return <div className="card empty">Loading your positions and history…</div>;
  }

  const emptyCopy =
    !positions.length && tab === 'all'
      ? {
          title: 'No protections yet',
          desc: 'Protect your first token in under a minute. Active and closed trails will appear here.',
          cta: true
        }
      : tab === 'active'
      ? {
          title: 'No active protections right now',
          desc: 'All of your past positions are archived in History, or lock a new token to start trailing.',
          cta: true
        }
      : tab === 'history'
        ? {
            title:
              historyStatus === 'all'
                ? 'No closed positions yet'
                : `No ${historyStatus === 'secured' ? 'secured' : historyStatus} positions yet`,
            desc: 'Completed, cancelled, and failed trails will appear here with full proceeds and stage history.',
            cta: !positions.length
          }
        : {
            title: 'No matching positions',
            desc: 'Adjust your filter to view your positions.',
            cta: false
          };

  return (
    <div className="hist-shell">
      <WalletSummaryStrip summary={summary} />

      <div className="hist-toolbar">
        <div className="hist-tabs" role="tablist" aria-label="Filter positions">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            className={`hist-tab ${tab === 'all' ? 'active' : ''}`}
            onClick={() => setTab('all')}
          >
            All <span className="hist-count mono">{summary.total}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'active'}
            className={`hist-tab ${tab === 'active' ? 'active' : ''}`}
            onClick={() => setTab('active')}
          >
            Active <span className="hist-count mono">{summary.protecting}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={`hist-tab ${tab === 'history' ? 'active' : ''}`}
            onClick={() => setTab('history')}
          >
            History <span className="hist-count mono">{summary.historical}</span>
          </button>
        </div>

        <div className="hist-controls">
          <label className="hist-sort-wrap">
            <span className="small mono">Sort</span>
            <select
              className="hist-select mono"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              aria-label="Sort positions"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="banked">Highest banked</option>
            </select>
          </label>

          <button
            type="button"
            className="hist-export-btn mono"
            disabled={!filteredPositions.length}
            onClick={() => exportCsv(filteredPositions)}
            title="Export visible positions as CSV"
          >
            <DownloadIcon />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {tab === 'history' && (
        <div className="hist-subfilters" role="group" aria-label="Filter history by status">
          {[
            {key: 'all', label: 'All history', count: summary.historical},
            {key: 'secured', label: 'All secured', count: summary.secured},
            {key: 'cancelled', label: 'Cancelled', count: summary.cancelled},
            {key: 'failed', label: 'Failed', count: summary.failed}
          ].map(f => (
            <button
              key={f.key}
              type="button"
              className={`hist-subpill mono ${historyStatus === f.key ? 'active' : ''} tone-${f.key}`}
              onClick={() => setHistoryStatus(f.key)}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>
      )}

      {!filteredPositions.length ? (
        <div className="card empty hist-empty">
          <h3>{emptyCopy.title}</h3>
          <p className="small">{emptyCopy.desc}</p>
          {emptyCopy.cta && (
            <button className="btn red" onClick={() => go('app')}>
              Protect my tokens
            </button>
          )}
        </div>
      ) : (
        <div className="g3 hist-grid">
          {filteredPositions.map(item => (
            <PositionCard
              key={item.idStr}
              item={item}
              cancellingId={cancellingId}
              onCancel={cancel}
              onInspect={pid => go('inspect/' + String(pid))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
