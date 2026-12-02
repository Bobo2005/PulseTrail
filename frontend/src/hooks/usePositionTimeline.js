import {useCallback, useEffect, useMemo, useState} from 'react';
import {usePublicClient} from 'wagmi';
import {createPublicClient, defineChain, formatUnits, http, parseAbiItem} from 'viem';
import {ADDR, BASE_ID, REACTIVE_ID} from '../config/contracts.js';

const BASE_DEPLOY_BLOCK = 65055146n;
const REACTIVE_DEPLOY_BLOCK = 11139276n;
const BASE_CHUNK_SIZE = 9000n;
const REACTIVE_CHUNK_SIZE = 9000n;
const MAX_CHUNKS_PER_PASS = 6;

const reactiveMainnet = defineChain({
  id: REACTIVE_ID,
  name: 'Reactive Mainnet',
  nativeCurrency: {name: 'REACT', symbol: 'REACT', decimals: 18},
  rpcUrls: {default: {http: ['https://mainnet-rpc.rnk.dev/']}}
});

const reactiveClient = createPublicClient({
  chain: reactiveMainnet,
  transport: http('https://mainnet-rpc.rnk.dev/')
});

// Base Mainnet (8453) — PulseTrailCallback events
const EVT_REGISTERED = parseAbiItem(
  'event PositionRegistered(uint256 indexed positionId, address indexed owner, address indexed pair, address tokenIn, address tokenOut, bool isToken0, uint256 initialBalance, uint256 entryPrice, uint256 activationPrice, uint256 hardFloorPrice, uint16[3] baseTrailBps, uint16[3] exitPortionBps, uint16 volatilityMultiplierBps, uint16 maxWideningBps, uint16 maxSlippageBps)'
);
const EVT_STAGE_EXIT = parseAbiItem(
  'event StageExitExecuted(uint256 indexed positionId, uint8 indexed stage, uint256 amountSold, uint256 proceedsReceived, uint256 remainingBalance)'
);
const EVT_SWAP_FAILED = parseAbiItem(
  'event SwapFailed(uint256 indexed positionId, uint8 indexed stage, uint256 amountAttempted, string reason)'
);
const EVT_CANCELLED = parseAbiItem(
  'event PositionCancelled(uint256 indexed positionId, address indexed owner, uint256 amountReturned)'
);

// Reactive Mainnet (1597) — PulseTrailReactive events
const EVT_TRACKED = parseAbiItem(
  'event PositionTracked(uint256 indexed positionId, address indexed pair, uint256 entryPrice, uint256 activationPrice)'
);
const EVT_PROFIT_ACTIVATED = parseAbiItem(
  'event ProfitActivated(uint256 indexed positionId, uint256 activationPrice, uint256 currentPrice, uint256 timestamp)'
);
const EVT_STAGE_TRIGGERED = parseAbiItem(
  'event StageTriggered(uint256 indexed positionId, uint8 indexed stageTriggered, uint256 triggerPrice, uint256 highWaterMark, uint256 amountToSell, uint256 minAmountOut)'
);
const EVT_UNTRACKED = parseAbiItem(
  'event PositionUntracked(uint256 indexed positionId, string reason)'
);
const EVT_HWM_UPDATED = parseAbiItem(
  'event HighWaterMarkUpdated(uint256 indexed positionId, uint8 stage, uint256 oldHwm, uint256 newHwm, uint256 effectiveTrailBps, uint256 currentStopPrice)'
);
const EVT_VOL_UPDATED = parseAbiItem(
  'event VolatilityUpdated(uint256 indexed positionId, uint256 volatilityBps, uint16 effectiveTrailBps)'
);

const fmtAmt = (rawStr, decimals = 18, maxFrac = 4) => {
  try {
    const n = Number(formatUnits(BigInt(rawStr || '0'), decimals));
    if (!Number.isFinite(n)) return '0';
    return n.toLocaleString(undefined, {maximumFractionDigits: maxFrac});
  } catch {
    return '0';
  }
};

const fmtPx = rawStr => {
  try {
    const n = Number(formatUnits(BigInt(rawStr || '0'), 18));
    if (!Number.isFinite(n) || n === 0) return '0';
    if (n >= 1) return n.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 4});
    return n.toPrecision(4);
  } catch {
    return '0';
  }
};

const cacheKey = posId => `pt_timeline_v1_${String(posId)}`;

function readCache(posId) {
  try {
    const raw = localStorage.getItem(cacheKey(posId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.events)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(posId, payload) {
  try {
    localStorage.setItem(cacheKey(posId), JSON.stringify({version: 1, ...payload}));
  } catch {
    // ignore quota errors
  }
}

async function fetchLogsChunked(client, {address, events, args, fromBlock, toBlock, chunkSize}) {
  const collected = [];
  if (fromBlock > toBlock) return collected;

  let cursor = fromBlock;
  let chunks = 0;
  while (cursor <= toBlock && chunks < MAX_CHUNKS_PER_PASS) {
    const end = cursor + chunkSize - 1n < toBlock ? cursor + chunkSize - 1n : toBlock;
    const batch = await Promise.all(
      events.map(ev =>
        client
          .getLogs({address, event: ev, args, fromBlock: cursor, toBlock: end})
          .catch(() => [])
      )
    );
    for (const list of batch) {
      if (Array.isArray(list) && list.length) collected.push(...list);
    }
    cursor = end + 1n;
    chunks += 1;
  }
  return collected;
}

async function resolveBlockTimestamps(client, logs) {
  const uniqueBlocks = Array.from(
    new Set(logs.map(l => (l.blockNumber != null ? l.blockNumber.toString() : null)).filter(Boolean))
  );
  const tsMap = {};
  await Promise.all(
    uniqueBlocks.map(async bStr => {
      try {
        const blk = await client.getBlock({blockNumber: BigInt(bStr)});
        tsMap[bStr] = Number(blk.timestamp || 0n);
      } catch {
        tsMap[bStr] = 0;
      }
    })
  );
  return tsMap;
}

function normalizeBaseLog(log, tsMap) {
  const bStr = log.blockNumber != null ? log.blockNumber.toString() : '0';
  const ts = tsMap[bStr] || 0;
  const base = {
    uid: `base:${log.transactionHash}:${log.logIndex ?? 0}`,
    chain: 'base',
    chainId: BASE_ID,
    chainLabel: 'Base 8453',
    blockNumber: bStr,
    logIndex: Number(log.logIndex ?? 0),
    txHash: log.transactionHash,
    timestamp: ts,
    verbose: false,
    eventName: log.eventName
  };

  if (log.eventName === 'PositionRegistered') {
    return {
      ...base,
      tone: 'green',
      title: 'Asset Locked & Registered',
      stage: 0,
      meta: {
        initialBalance: (log.args?.initialBalance ?? 0n).toString(),
        entryPrice: (log.args?.entryPrice ?? 0n).toString(),
        activationPrice: (log.args?.activationPrice ?? 0n).toString()
      }
    };
  }

  if (log.eventName === 'StageExitExecuted') {
    const stage = Number(log.args?.stage ?? 0);
    return {
      ...base,
      tone: 'green',
      title: stage === 4 ? 'Hard Floor Exit Executed' : `Stage ${stage} Exit Executed`,
      stage,
      meta: {
        amountSold: (log.args?.amountSold ?? 0n).toString(),
        proceedsReceived: (log.args?.proceedsReceived ?? 0n).toString(),
        remainingBalance: (log.args?.remainingBalance ?? 0n).toString()
      }
    };
  }

  if (log.eventName === 'SwapFailed') {
    const stage = Number(log.args?.stage ?? 0);
    return {
      ...base,
      tone: 'red',
      title: `Stage ${stage} Swap Reverted Safely`,
      stage,
      meta: {
        amountAttempted: (log.args?.amountAttempted ?? 0n).toString(),
        reason: String(log.args?.reason || 'Router revert / slippage guard')
      }
    };
  }

  if (log.eventName === 'PositionCancelled') {
    return {
      ...base,
      tone: 'muted',
      title: 'Position Cancelled & Withdrawn',
      stage: null,
      meta: {
        amountReturned: (log.args?.amountReturned ?? 0n).toString()
      }
    };
  }

  return null;
}

function normalizeReactiveLog(log, tsMap) {
  const bStr = log.blockNumber != null ? log.blockNumber.toString() : '0';
  const ts =
    log.eventName === 'ProfitActivated' && log.args?.timestamp
      ? Number(log.args.timestamp)
      : tsMap[bStr] || 0;

  const base = {
    uid: `reactive:${log.transactionHash}:${log.logIndex ?? 0}`,
    chain: 'reactive',
    chainId: REACTIVE_ID,
    chainLabel: 'Reactive 1597',
    blockNumber: bStr,
    logIndex: Number(log.logIndex ?? 0),
    txHash: log.transactionHash,
    timestamp: ts,
    verbose: false,
    eventName: log.eventName
  };

  if (log.eventName === 'PositionTracked') {
    return {
      ...base,
      tone: 'purple',
      title: 'ReactVM Tracking Initialized',
      stage: 0,
      meta: {
        entryPrice: (log.args?.entryPrice ?? 0n).toString(),
        activationPrice: (log.args?.activationPrice ?? 0n).toString()
      }
    };
  }

  if (log.eventName === 'ProfitActivated') {
    return {
      ...base,
      tone: 'green',
      title: 'Profit Hurdle Cleared (Stage 0 → 1)',
      stage: 1,
      meta: {
        activationPrice: (log.args?.activationPrice ?? 0n).toString(),
        currentPrice: (log.args?.currentPrice ?? 0n).toString()
      }
    };
  }

  if (log.eventName === 'StageTriggered') {
    const stage = Number(log.args?.stageTriggered ?? 0);
    return {
      ...base,
      tone: 'amber',
      title: stage === 4 ? 'Hard Floor Triggered' : `Stage ${stage} Pullback Triggered`,
      stage,
      meta: {
        triggerPrice: (log.args?.triggerPrice ?? 0n).toString(),
        highWaterMark: (log.args?.highWaterMark ?? 0n).toString(),
        amountToSell: (log.args?.amountToSell ?? 0n).toString(),
        minAmountOut: (log.args?.minAmountOut ?? 0n).toString()
      }
    };
  }

  if (log.eventName === 'PositionUntracked') {
    return {
      ...base,
      tone: 'muted',
      title: 'ReactVM Tracking Closed',
      stage: null,
      meta: {
        reason: String(log.args?.reason || 'Completed or cancelled')
      }
    };
  }

  if (log.eventName === 'HighWaterMarkUpdated') {
    return {
      ...base,
      tone: 'amber',
      verbose: true,
      title: `Peak Ratcheted (Stage ${Number(log.args?.stage ?? 0)})`,
      stage: Number(log.args?.stage ?? 0),
      meta: {
        oldHwm: (log.args?.oldHwm ?? 0n).toString(),
        newHwm: (log.args?.newHwm ?? 0n).toString(),
        effectiveTrailBps: Number(log.args?.effectiveTrailBps ?? 0),
        currentStopPrice: (log.args?.currentStopPrice ?? 0n).toString()
      }
    };
  }

  if (log.eventName === 'VolatilityUpdated') {
    return {
      ...base,
      tone: 'amber',
      verbose: true,
      title: 'Volatility Buffer Adjusted',
      stage: null,
      meta: {
        volatilityBps: Number(log.args?.volatilityBps ?? 0),
        effectiveTrailBps: Number(log.args?.effectiveTrailBps ?? 0)
      }
    };
  }

  return null;
}

function buildDescription(ev, {symbolIn, symbolOut, decimalsIn, decimalsOut}) {
  const m = ev.meta || {};
  switch (ev.eventName) {
    case 'PositionRegistered':
      return `Locked ${fmtAmt(m.initialBalance, decimalsIn)} ${symbolIn} at entry ${fmtPx(m.entryPrice)} (activation @ ${fmtPx(m.activationPrice)}).`;
    case 'StageExitExecuted':
      return `Sold ${fmtAmt(m.amountSold, decimalsIn)} ${symbolIn} for ${fmtAmt(m.proceedsReceived, decimalsOut)} ${symbolOut}. Remaining in escrow: ${fmtAmt(m.remainingBalance, decimalsIn)} ${symbolIn}.`;
    case 'SwapFailed':
      return `Honeypot / slippage guard caught revert on ${fmtAmt(m.amountAttempted, decimalsIn)} ${symbolIn}: "${m.reason}". Tokens remain safe in vault.`;
    case 'PositionCancelled':
      return `Returned ${fmtAmt(m.amountReturned, decimalsIn)} ${symbolIn} directly to owner wallet.`;
    case 'PositionTracked':
      return `Subscribed in ReactVM at entry ${fmtPx(m.entryPrice)} watching for activation @ ${fmtPx(m.activationPrice)}.`;
    case 'ProfitActivated':
      return `Spot reached ${fmtPx(m.currentPrice)} (≥ ${fmtPx(m.activationPrice)}). Trailing stop armed.`;
    case 'StageTriggered':
      return `Pullback hit ${fmtPx(m.triggerPrice)} from peak ${fmtPx(m.highWaterMark)}. Dispatched Callback(8453) to sell ${fmtAmt(m.amountToSell, decimalsIn)} ${symbolIn} (min out ${fmtAmt(m.minAmountOut, decimalsOut)} ${symbolOut}).`;
    case 'PositionUntracked':
      return `Stopped monitoring on Reactive Network: ${m.reason}.`;
    case 'HighWaterMarkUpdated':
      return `New peak ${fmtPx(m.newHwm)} (up from ${fmtPx(m.oldHwm)}). Effective trail ${(m.effectiveTrailBps / 100).toFixed(2)}%, stop @ ${fmtPx(m.currentStopPrice)}.`;
    case 'VolatilityUpdated':
      return `8-tick rolling volatility σ = ${m.volatilityBps} bps → effective trail ${(m.effectiveTrailBps / 100).toFixed(2)}%.`;
    default:
      return '';
  }
}

function attachLatencyAndSort(rawEvents, tokenMeta) {
  // Index Reactive StageTriggered timestamps by stage
  const triggerByStage = new Map();
  for (const ev of rawEvents) {
    if (ev.eventName === 'StageTriggered' && ev.stage != null && ev.timestamp > 0) {
      triggerByStage.set(ev.stage, ev.timestamp);
    }
  }

  return rawEvents
    .map(ev => {
      let latencySec = null;
      if (
        (ev.eventName === 'StageExitExecuted' || ev.eventName === 'SwapFailed') &&
        ev.stage != null &&
        ev.timestamp > 0 &&
        triggerByStage.has(ev.stage)
      ) {
        const diff = ev.timestamp - triggerByStage.get(ev.stage);
        if (diff >= 0 && diff <= 600) latencySec = diff;
      }

      const explorerUrl = ev.txHash
        ? ev.chain === 'base'
          ? `https://basescan.org/tx/${ev.txHash}`
          : `https://reactscan.net/tx/${ev.txHash}`
        : null;

      return {
        ...ev,
        description: buildDescription(ev, tokenMeta),
        latencySec,
        explorerUrl
      };
    })
    .sort((a, b) => {
      if (a.timestamp !== b.timestamp) return (a.timestamp || 0) - (b.timestamp || 0);
      if (a.chain !== b.chain) return a.chain === 'reactive' ? -1 : 1;
      return a.logIndex - b.logIndex;
    });
}

export function usePositionTimeline({
  posId,
  position,
  symbolIn,
  symbolOut,
  decimalsIn,
  decimalsOut,
  includeVerbose = false
}) {
  const baseClient = usePublicClient({chainId: BASE_ID});
  const [rawEvents, setRawEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [reactiveNote, setReactiveNote] = useState(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const refresh = useCallback(() => {
    setRefreshNonce(n => n + 1);
  }, []);

  useEffect(() => {
    if (posId === null || !position || !baseClient) return;
    let cancelled = false;

    async function syncTimeline() {
      const cached = readCache(posId);
      const isClosed = Number(position.status ?? 0) !== 0;

      // Instant render from cache for finalized closed positions (unless manual refresh triggered)
      if (cached && cached.finalized && isClosed && refreshNonce === 0) {
        if (!cancelled) {
          setRawEvents(cached.events);
          setFromCache(true);
          setReactiveNote(cached.reactiveNote || null);
          setLoading(false);
        }
        return;
      }

      if (cached && cached.events.length > 0 && !cancelled) {
        setRawEvents(cached.events);
        setFromCache(true);
      }
      if (!cancelled) setLoading(true);

      const mergedMap = new Map();
      if (cached?.events) {
        for (const ev of cached.events) mergedMap.set(ev.uid, ev);
      }

      // 1. Fetch Base Mainnet (8453) logs
      let latestBase = 0n;
      try {
        latestBase = await baseClient.getBlockNumber();
        let startBase = BASE_DEPLOY_BLOCK;
        if (cached?.lastBaseBlock && refreshNonce === 0) {
          const next = BigInt(cached.lastBaseBlock) + 1n;
          startBase = next > BASE_DEPLOY_BLOCK ? next : BASE_DEPLOY_BLOCK;
        } else {
          const ageSecs = BigInt(
            Math.max(0, Math.floor(Date.now() / 1000) - Number(position.createdAt || 0n))
          );
          const estBlocksAgo = ageSecs / 2n + 2000n;
          const maxWindow = BASE_CHUNK_SIZE * BigInt(MAX_CHUNKS_PER_PASS);
          const boundedLookback = estBlocksAgo < maxWindow ? estBlocksAgo : maxWindow;
          const candidate = latestBase > boundedLookback ? latestBase - boundedLookback : BASE_DEPLOY_BLOCK;
          startBase = candidate > BASE_DEPLOY_BLOCK ? candidate : BASE_DEPLOY_BLOCK;
        }

        const baseLogs = await fetchLogsChunked(baseClient, {
          address: ADDR.vault,
          events: [EVT_REGISTERED, EVT_STAGE_EXIT, EVT_SWAP_FAILED, EVT_CANCELLED],
          args: {positionId: posId},
          fromBlock: startBase,
          toBlock: latestBase,
          chunkSize: BASE_CHUNK_SIZE
        });

        const baseTs = await resolveBlockTimestamps(baseClient, baseLogs);
        for (const lg of baseLogs) {
          const norm = normalizeBaseLog(lg, baseTs);
          if (norm) mergedMap.set(norm.uid, norm);
        }
      } catch {
        // Base RPC log query failed; preserve cached/fallback events
      }

      // 2. Fetch Reactive Mainnet (1597) logs (gracefully handle private ReactVM log visibility)
      let latestReactive = 0n;
      let rNote = null;
      let reactiveCount = 0;
      try {
        latestReactive = await reactiveClient.getBlockNumber();
        let startReactive = REACTIVE_DEPLOY_BLOCK;
        if (cached?.lastReactiveBlock && refreshNonce === 0) {
          const next = BigInt(cached.lastReactiveBlock) + 1n;
          startReactive = next > REACTIVE_DEPLOY_BLOCK ? next : REACTIVE_DEPLOY_BLOCK;
        } else {
          const ageSecs = BigInt(
            Math.max(0, Math.floor(Date.now() / 1000) - Number(position.createdAt || 0n))
          );
          const estBlocksAgo = ageSecs + 2000n;
          const maxWindow = REACTIVE_CHUNK_SIZE * BigInt(MAX_CHUNKS_PER_PASS);
          const boundedLookback = estBlocksAgo < maxWindow ? estBlocksAgo : maxWindow;
          const candidate =
            latestReactive > boundedLookback ? latestReactive - boundedLookback : REACTIVE_DEPLOY_BLOCK;
          startReactive = candidate > REACTIVE_DEPLOY_BLOCK ? candidate : REACTIVE_DEPLOY_BLOCK;
        }

        const reactiveEventsToQuery = [
          EVT_TRACKED,
          EVT_PROFIT_ACTIVATED,
          EVT_STAGE_TRIGGERED,
          EVT_UNTRACKED,
          EVT_HWM_UPDATED,
          EVT_VOL_UPDATED
        ];

        const rLogs = await fetchLogsChunked(reactiveClient, {
          address: ADDR.brain,
          events: reactiveEventsToQuery,
          args: {positionId: posId},
          fromBlock: startReactive,
          toBlock: latestReactive,
          chunkSize: REACTIVE_CHUNK_SIZE
        });

        reactiveCount = rLogs.length;
        const rTs = await resolveBlockTimestamps(reactiveClient, rLogs);
        for (const lg of rLogs) {
          const norm = normalizeReactiveLog(lg, rTs);
          if (norm) mergedMap.set(norm.uid, norm);
        }
      } catch {
        rNote = 'Reactive Mainnet (1597) RPC did not return historical ReactVM logs; showing Base Mainnet vault proofs.';
      }

      const allEvents = Array.from(mergedMap.values());
      const hasReactive = allEvents.some(e => e.chain === 'reactive');
      if (!hasReactive && reactiveCount === 0 && !rNote) {
        rNote =
          'ReactVM internal logs are private on public RNK RPC nodes unless indexed on ReactScan — Base Mainnet settlement proofs are shown below.';
      }

      // If PositionRegistered wasn't inside the scanned RPC window, synthesize a verified Vault State anchor
      const hasRegistered = allEvents.some(e => e.eventName === 'PositionRegistered');
      if (!hasRegistered && Number(position.createdAt || 0n) > 0) {
        allEvents.push({
          uid: `base:state:registered:${String(posId)}`,
          chain: 'base',
          chainId: BASE_ID,
          chainLabel: 'Base 8453',
          blockNumber: null,
          logIndex: -1,
          txHash: null,
          timestamp: Number(position.createdAt),
          verbose: false,
          eventName: 'PositionRegistered',
          tone: 'green',
          title: 'Asset Locked & Registered',
          stage: 0,
          fromVaultState: true,
          meta: {
            initialBalance: (position.initialBalance ?? 0n).toString(),
            entryPrice: (position.entryPrice ?? 0n).toString(),
            activationPrice: (position.activationPrice ?? 0n).toString()
          }
        });
      }

      if (cancelled) return;

      writeCache(posId, {
        lastBaseBlock: latestBase > 0n ? latestBase.toString() : cached?.lastBaseBlock || '0',
        lastReactiveBlock: latestReactive > 0n ? latestReactive.toString() : cached?.lastReactiveBlock || '0',
        finalized: isClosed && allEvents.length > 0,
        reactiveNote: rNote,
        events: allEvents
      });

      setRawEvents(allEvents);
      setFromCache(false);
      setReactiveNote(rNote);
      setLoading(false);
    }

    syncTimeline();
    return () => {
      cancelled = true;
    };
  }, [posId, position, baseClient, refreshNonce]);

  const tokenMeta = useMemo(
    () => ({symbolIn, symbolOut, decimalsIn, decimalsOut}),
    [symbolIn, symbolOut, decimalsIn, decimalsOut]
  );

  const allEnriched = useMemo(
    () => attachLatencyAndSort(rawEvents, tokenMeta),
    [rawEvents, tokenMeta]
  );

  const verboseCount = useMemo(
    () => allEnriched.filter(e => e.verbose).length,
    [allEnriched]
  );

  const events = useMemo(
    () => (includeVerbose ? allEnriched : allEnriched.filter(e => !e.verbose)),
    [allEnriched, includeVerbose]
  );

  return {
    events,
    verboseCount,
    loading,
    fromCache,
    reactiveNote,
    refresh
  };
}
