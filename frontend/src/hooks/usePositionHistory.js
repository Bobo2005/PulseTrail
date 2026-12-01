import {useCallback, useMemo} from 'react';
import {useReadContract, useReadContracts} from 'wagmi';
import {formatUnits} from 'viem';
import {ADDR, BASE_ID, CALLBACK_ABI, ERC20_ABI, TOKENS} from '../config/contracts.js';

export const STATUS_LABELS = ['Protecting', 'All secured', 'Cancelled', 'Failed'];
export const STATUS_KEYS = ['protecting', 'secured', 'cancelled', 'failed'];

const findKnownToken = addr => TOKENS.find(t => t.address === addr?.toLowerCase());

export const formatAmount = (val, decimals = 18, maxFractionDigits = 4) => {
  const num = Number(formatUnits(val || 0n, decimals));
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString(undefined, {maximumFractionDigits: maxFractionDigits});
};

export const formatPrice1e18 = val1e18 => {
  const num = Number(formatUnits(val1e18 || 0n, 18));
  if (!Number.isFinite(num) || num === 0) return '0';
  if (num >= 1) return num.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 4});
  return num.toPrecision(4);
};

export const formatTimestamp = unixSec => {
  if (!unixSec || unixSec <= 0) return '—';
  const d = new Date(unixSec * 1000);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const shortAddr = a => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : 'Token');

const csvEscape = val => {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

export function exportHistoryCsv(positions, address) {
  if (!positions?.length) return;
  const headers = [
    'Position ID',
    'Token',
    'Quote Token',
    'Status',
    'Created Date',
    'Initial Amount',
    'Remaining Amount',
    'Banked Proceeds',
    'Entry Price',
    'Activation Target',
    'Stage Reached'
  ];

  const rows = positions.map(item => [
    item.idStr,
    item.symbolIn,
    item.symbolOut,
    item.statusLabel,
    item.createdDate ? item.createdDate.toISOString() : '',
    formatUnits(item.raw.initialBalance || 0n, item.decimalsIn),
    formatUnits(item.raw.remainingBalance || 0n, item.decimalsIn),
    formatUnits(item.raw.totalProceeds || 0n, item.decimalsOut),
    formatUnits(item.raw.entryPrice || 0n, 18),
    formatUnits(item.raw.activationPrice || 0n, 18),
    item.stageLabel
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(csvEscape).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const tag = address ? `${address.slice(0, 6)}-${address.slice(-4)}` : 'wallet';
  const a = document.createElement('a');
  a.href = url;
  a.download = `pulsetrail-history-${tag.toLowerCase()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function usePositionHistory(address) {
  const idsQuery = useReadContract({
    address: ADDR.vault,
    abi: CALLBACK_ABI,
    functionName: 'getUserPositions',
    args: address ? [address] : undefined,
    chainId: BASE_ID,
    query: {enabled: !!address, refetchInterval: 10000}
  });

  const ids = useMemo(() => idsQuery.data || [], [idsQuery.data]);

  const positionsQuery = useReadContracts({
    contracts: ids.map(id => ({
      address: ADDR.vault,
      abi: CALLBACK_ABI,
      functionName: 'getPosition',
      args: [id],
      chainId: BASE_ID
    })),
    query: {enabled: ids.length > 0, refetchInterval: 10000}
  });

  // Collect unique custom token addresses (both tokenIn and tokenOut) not present in TOKENS
  const unknownTokenAddrs = useMemo(() => {
    const seen = new Set();
    const list = [];
    const results = positionsQuery.data || [];
    for (const entry of results) {
      const p = entry?.result;
      if (!p) continue;
      for (const addr of [p.tokenIn, p.tokenOut]) {
        if (!addr) continue;
        const lower = addr.toLowerCase();
        if (!findKnownToken(lower) && !seen.has(lower)) {
          seen.add(lower);
          list.push(addr);
        }
      }
    }
    return list;
  }, [positionsQuery.data]);

  const metaContracts = useMemo(
    () =>
      unknownTokenAddrs.flatMap(addr => [
        {address: addr, abi: ERC20_ABI, functionName: 'symbol', chainId: BASE_ID},
        {address: addr, abi: ERC20_ABI, functionName: 'decimals', chainId: BASE_ID}
      ]),
    [unknownTokenAddrs]
  );

  const metaQuery = useReadContracts({
    contracts: metaContracts,
    query: {enabled: metaContracts.length > 0, staleTime: 60000}
  });

  const customTokenMap = useMemo(() => {
    const map = {};
    const data = metaQuery.data || [];
    unknownTokenAddrs.forEach((addr, idx) => {
      const sym = data[idx * 2]?.result;
      const dec = data[idx * 2 + 1]?.result;
      map[addr.toLowerCase()] = {
        symbol: typeof sym === 'string' && sym.trim() ? sym.trim() : shortAddr(addr),
        decimals: typeof dec === 'number' ? dec : Number(dec ?? 18)
      };
    });
    return map;
  }, [unknownTokenAddrs, metaQuery.data]);

  const positions = useMemo(() => {
    const results = positionsQuery.data || [];
    return ids
      .map((id, idx) => {
        const p = results[idx]?.result;
        if (!p) return null;

        const inAddr = p.tokenIn?.toLowerCase() || '';
        const outAddr = p.tokenOut?.toLowerCase() || '';
        const knownIn = findKnownToken(inAddr);
        const knownOut = findKnownToken(outAddr);
        const customIn = customTokenMap[inAddr];
        const customOut = customTokenMap[outAddr];

        const symbolIn = knownIn?.symbol || customIn?.symbol || shortAddr(p.tokenIn);
        const decimalsIn = knownIn?.decimals ?? customIn?.decimals ?? 18;
        const symbolOut = knownOut?.symbol || customOut?.symbol || shortAddr(p.tokenOut);
        const decimalsOut = knownOut?.decimals ?? customOut?.decimals ?? 18;

        const status = Number(p.status ?? 0);
        const statusLabel = STATUS_LABELS[status] || 'Unknown';
        const statusKey = STATUS_KEYS[status] || 'unknown';
        const currentStage = Number(p.currentStage ?? 0);

        const initial = p.initialBalance || 0n;
        const remaining = p.remainingBalance || 0n;
        const proceeds = p.totalProceeds || 0n;

        const percentRemaining = initial > 0n ? Number((remaining * 100n) / initial) : 0;
        const percentSold = Math.max(0, 100 - percentRemaining);

        const entry = p.entryPrice || 0n;
        const activation = p.activationPrice || 0n;
        const activationPct =
          entry > 0n
            ? Math.round((Number((activation * 10000n) / entry) / 10000 - 1) * 100)
            : 0;

        const createdAt = Number(p.createdAt || 0n);
        const createdDate = createdAt > 0 ? new Date(createdAt * 1000) : null;

        let stageLabel;
        if (currentStage === 4) {
          stageLabel = 'Hard floor';
        } else if (status === 1) {
          stageLabel = '3/3 stages';
        } else {
          stageLabel = `${Math.min(currentStage, 3)}/3 stages`;
        }

        const proceedsNumber = Number(formatUnits(proceeds, decimalsOut));

        return {
          id,
          idStr: String(id),
          raw: p,
          status,
          statusLabel,
          statusKey,
          isActive: status === 0,
          isHistorical: status !== 0,
          symbolIn,
          decimalsIn,
          symbolOut,
          decimalsOut,
          initialFormatted: formatAmount(initial, decimalsIn),
          remainingFormatted: formatAmount(remaining, decimalsIn),
          proceedsFormatted: formatAmount(proceeds, decimalsOut),
          proceedsNumber: Number.isFinite(proceedsNumber) ? proceedsNumber : 0,
          entryPriceFormatted: formatPrice1e18(entry),
          activationPriceFormatted: formatPrice1e18(activation),
          percentRemaining,
          percentSold,
          activationPct,
          currentStage,
          stageLabel,
          createdAt,
          createdDate,
          createdLabel: formatTimestamp(createdAt)
        };
      })
      .filter(Boolean);
  }, [ids, positionsQuery.data, customTokenMap]);

  const summary = useMemo(() => {
    let protecting = 0;
    let secured = 0;
    let cancelled = 0;
    let failed = 0;
    const bankedMap = new Map();

    for (const item of positions) {
      if (item.status === 0) protecting += 1;
      else if (item.status === 1) secured += 1;
      else if (item.status === 2) cancelled += 1;
      else if (item.status === 3) failed += 1;

      const proceeds = item.raw.totalProceeds || 0n;
      if (proceeds > 0n) {
        const key = `${item.symbolOut}:${item.decimalsOut}`;
        const prev = bankedMap.get(key) || {
          symbol: item.symbolOut,
          decimals: item.decimalsOut,
          rawTotal: 0n
        };
        prev.rawTotal += proceeds;
        bankedMap.set(key, prev);
      }
    }

    const bankedByToken = Array.from(bankedMap.values())
      .map(entry => ({
        ...entry,
        formatted: formatAmount(entry.rawTotal, entry.decimals)
      }))
      .sort((a, b) => (b.rawTotal > a.rawTotal ? 1 : b.rawTotal < a.rawTotal ? -1 : 0));

    return {
      total: positions.length,
      protecting,
      secured,
      cancelled,
      failed,
      historical: secured + cancelled + failed,
      bankedByToken
    };
  }, [positions]);

  const refetch = useCallback(() => {
    idsQuery.refetch();
    positionsQuery.refetch();
  }, [idsQuery, positionsQuery]);

  const exportCsv = useCallback(
    list => exportHistoryCsv(list ?? positions, address),
    [positions, address]
  );

  return {
    ids,
    positions,
    summary,
    isLoading: idsQuery.isLoading || (ids.length > 0 && positionsQuery.isLoading && positions.length === 0),
    isRefetching: idsQuery.isFetching || positionsQuery.isFetching,
    refetch,
    exportCsv
  };
}
