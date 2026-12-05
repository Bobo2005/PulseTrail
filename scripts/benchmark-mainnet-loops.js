#!/usr/bin/env node
/**
 * PulseTrail — Multi-Loop Live Mainnet Benchmark (12+ Runs & Full 3-Stage Lifecycle)
 *
 * Executes 4 complete 3-stage positions (4 x 3 = 12 live cross-chain callback loops)
 * across Base Mainnet (8453) <-> Reactive Mainnet (1597), recording every T0, T1, T2
 * transaction hash, block number, UTC timestamp, and min / p50 / p95 / max latency.
 *
 * Usage:
 *   node scripts/benchmark-mainnet-loops.js
 */

const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { ethers } = require("ethers");

const BASE_RPC = process.env.BASE_MAINNET_RPC_URL || "https://mainnet.base.org";
const BASE_READ_RPC = "https://base-rpc.publicnode.com";
const REACTIVE_RPC = process.env.REACTIVE_MAINNET_RPC_URL || "https://mainnet-rpc.rnk.dev/";

const BASE_OMNI_PROXY = "0xCc780DdE33f56f55dE778D42c930959374a4a068";
const RNK_OMNI_SYSTEM = "0x8888888888888888888888888888888888888888";
const VAULT = "0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51";
const BRAIN = "0x72B383108B3EB50EBE0F390818dE72fedb121769";
const DEMO_PAIR = "0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394";
const TOKEN_IN = "0x43613f719a59D8484ABDF416ecea590D397e1058";
const TOKEN_OUT = "0x0148092cAA0C83431eFd7306F6c88D10e9978Da6";

const NUM_POSITIONS = Number(process.env.BENCH_POSITIONS || 4); // 4 x 3 stages = 12 live loops
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(3));
}

function summarize(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    min: sorted[0] ?? 0,
    p50: percentile(sorted, 50),
    mean: sorted.length ? Number((sum / sorted.length).toFixed(3)) : 0,
    p95: percentile(sorted, 95),
    max: sorted[sorted.length - 1] ?? 0
  };
}

async function main() {
  const key = process.env.DEPLOYER_PRIVATE_KEY || process.env.PRIVATE_KEY;
  if (!key) throw new Error("Missing DEPLOYER_PRIVATE_KEY in .env");

  const baseWrite = new ethers.JsonRpcProvider(BASE_RPC, 8453);
  const baseRead = new ethers.JsonRpcProvider(BASE_READ_RPC, 8453);
  const rnk = new ethers.JsonRpcProvider(REACTIVE_RPC, 1597);

  const baseW = new ethers.Wallet(key, baseWrite);
  const rnkW = new ethers.Wallet(key, rnk);

  const cbArt = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../out/PulseTrailCallback.sol/PulseTrailCallback.json"), "utf8"));
  const rxArt = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../out/PulseTrailReactive.sol/PulseTrailReactive.json"), "utf8"));
  const cbIface = new ethers.Interface(cbArt.abi);
  const rxIface = new ethers.Interface(rxArt.abi);

  const sysAbi = ["function depositTo(address) payable", "function reserves(address) view returns (uint256)", "function debt(address) view returns (uint256)"];
  const rnkSys = new ethers.Contract(RNK_OMNI_SYSTEM, sysAbi, rnkW);
  const baseProxy = new ethers.Contract(BASE_OMNI_PROXY, sysAbi, baseRead);

  console.log("======================================================================");
  console.log("  PulseTrail — Multi-Loop Live Mainnet Benchmark (Base 8453 <-> RNK 1597)");
  console.log("======================================================================");

  const [baseEth, rnkReact, rnkRes, baseRes] = await Promise.all([
    baseRead.getBalance(baseW.address),
    rnk.getBalance(rnkW.address),
    rnkSys.reserves(BRAIN),
    baseProxy.reserves(VAULT)
  ]);

  console.log(`Wallet Base ETH:    ${ethers.formatEther(baseEth)} ETH`);
  console.log(`Wallet RNK REACT:   ${ethers.formatEther(rnkReact)} REACT`);
  console.log(`Brain RNK Reserves: ${ethers.formatEther(rnkRes)} REACT`);
  console.log(`Vault Base Reserves:${ethers.formatEther(baseRes)} ETH`);

  // Top up Brain reserves if < 1.2 REACT so 12+ loops run uninterrupted
  if (rnkRes < ethers.parseEther("1.2")) {
    console.log("\n[Pre-Flight] Topping up Reactive Brain reserves by +1.0 REACT...");
    const fee = await rnk.getFeeData();
    const rnkNonce = await rnk.getTransactionCount(rnkW.address, "latest");
    const topTx = await rnkSys.depositTo(BRAIN, {
      value: ethers.parseEther("1.0"),
      nonce: rnkNonce,
      maxPriorityFeePerGas: fee.maxPriorityFeePerGas && fee.maxPriorityFeePerGas > 0n ? fee.maxPriorityFeePerGas : 1000000000n,
      maxFeePerGas: fee.maxFeePerGas && fee.maxFeePerGas > 0n ? fee.maxFeePerGas + 1000000000n : 200000000000n
    });
    await topTx.wait();
    console.log(`  -> depositTo(+1.0 REACT) tx: ${topTx.hash} | New reserves: ${ethers.formatEther(await rnkSys.reserves(BRAIN))} REACT`);
  }

  const vault = new ethers.Contract(VAULT, cbArt.abi, baseW);
  const vaultRead = new ethers.Contract(VAULT, cbArt.abi, baseRead);
  const pair = new ethers.Contract(DEMO_PAIR, ["function setReserves(uint112,uint112) external"], baseW);
  const tokenIn = new ethers.Contract(TOKEN_IN, ["function approve(address,uint256) returns (bool)", "function allowance(address,address) view returns (uint256)"], baseW);

  const amountPerPos = ethers.parseUnits("5000", 18);
  const totalNeeded = amountPerPos * BigInt(NUM_POSITIONS);
  const currentAllowance = await tokenIn.allowance(baseW.address, VAULT);
  if (currentAllowance < totalNeeded) {
    console.log(`\n[Pre-Flight] Approving ${ethers.formatUnits(totalNeeded, 18)} PTRAIL for ${NUM_POSITIONS} positions...`);
    const appTx = await tokenIn.approve(VAULT, totalNeeded);
    await appTx.wait();
    console.log(`  -> approve tx: ${appTx.hash}`);
  }

  const r0 = ethers.parseUnits("1000000", 18);
  const stages = [
    { stage: 1, portion: "40%", priceLabel: "$1.32 (-12.0%)", r1: ethers.parseUnits("1320000", 18) },
    { stage: 2, portion: "30%", priceLabel: "$1.18 (-10.6%)", r1: ethers.parseUnits("1180000", 18) },
    { stage: 3, portion: "30%", priceLabel: "$1.06 (-10.2%)", r1: ethers.parseUnits("1060000", 18) }
  ];

  const runs = [];
  const positionsSummary = [];

  for (let pIdx = 0; pIdx < NUM_POSITIONS; pIdx++) {
    console.log(`\n==================== POSITION RUN ${pIdx + 1}/${NUM_POSITIONS} ====================`);
    // Reset pool to $1.00 before registration
    await (await pair.setReserves(r0, r0)).wait();

    const regTx = await vault.createPosition({
      tokenIn: TOKEN_IN,
      tokenOut: TOKEN_OUT,
      pair: DEMO_PAIR,
      amountIn: amountPerPos,
      activationProfitBps: 1500, // +15% ($1.15)
      hardFloorPrice: ethers.parseUnits("0.70", 18),
      baseTrailBps: [800, 600, 500],
      exitPortionBps: [4000, 3000, 3000],
      volatilityMultiplierBps: 15000,
      maxWideningBps: 200,
      maxSlippageBps: 500
    });
    const regRec = await regTx.wait();
    const regBlk = await baseRead.getBlock(regRec.blockNumber);
    const ids = await vaultRead.getUserPositions(baseW.address);
    const posId = ids[ids.length - 1];
    console.log(`  -> Registered Position #${posId} | tx: ${regTx.hash} (Block ${regRec.blockNumber})`);
    await sleep(5000);

    // Rally to $1.50 to clear +15% activation and set HWM = $1.50
    const rallyTx = await pair.setReserves(r0, ethers.parseUnits("1500000", 18));
    await rallyTx.wait();
    console.log(`  -> Rally to $1.50 tx: ${rallyTx.hash}`);
    await sleep(5000);

    for (const st of stages) {
      const rnkStartBlk = await rnk.getBlockNumber();
      const baseStartBlk = await baseRead.getBlockNumber();

      const pullTx = await pair.setReserves(r0, st.r1);
      const pullRec = await pullTx.wait();
      const pullBlk = await baseRead.getBlock(pullRec.blockNumber);
      const t0 = Number(pullBlk.timestamp);
      console.log(`  [Pos #${posId} Stage ${st.stage}] Pullback ${st.priceLabel} T0 tx: ${pullTx.hash} (Block ${pullRec.blockNumber}, TS ${t0})`);

      // Poll getPosition every 2.5s until stage advances (avoiding eth_getLogs rate limits)
      let landed = false;
      for (let attempt = 0; attempt < 24; attempt++) {
        await sleep(2500);
        const pos = await vaultRead.getPosition(posId);
        if (Number(pos.currentStage) >= st.stage || Number(pos.status) !== 0) {
          landed = true;
          break;
        }
      }

      if (!landed) {
        throw new Error(`Timed out waiting for Pos #${posId} Stage ${st.stage} callback`);
      }

      const baseLatest = await baseRead.getBlockNumber();
      const exitLogs = await baseRead.getLogs({
        address: VAULT,
        fromBlock: baseStartBlk,
        toBlock: baseLatest,
        topics: [cbIface.getEvent("StageExitExecuted").topicHash]
      });

      const matchedExit = exitLogs.find((lg) => {
        const parsed = cbIface.parseLog(lg);
        return parsed.args.positionId === posId && Number(parsed.args.stage) === st.stage;
      });
      if (!matchedExit) {
        throw new Error(`StageExitExecuted log not found for Pos #${posId} Stage ${st.stage}`);
      }
      const exitParsed = cbIface.parseLog(matchedExit);
      const exitBlk = await baseRead.getBlock(matchedExit.blockNumber);
      const t2 = Number(exitBlk.timestamp);

      // Fetch corresponding StageTriggered on Reactive Mainnet (1597)
      await sleep(1000);
      const rnkLatest = await rnk.getBlockNumber();
      const rxLogs = await rnk.getLogs({
        address: BRAIN,
        fromBlock: Math.max(0, rnkStartBlk - 5),
        toBlock: rnkLatest,
        topics: [rxIface.getEvent("StageTriggered").topicHash]
      });
      const matchedRx = rxLogs.find((lg) => {
        const parsed = rxIface.parseLog(lg);
        return parsed.args.positionId === posId && Number(parsed.args.stageTriggered) === st.stage;
      });
      if (!matchedRx) {
        throw new Error(`StageTriggered log not found on RNK for Pos #${posId} Stage ${st.stage}`);
      }
      const rxBlk = await rnk.getBlock(matchedRx.blockNumber);
      const t1 = Number(rxBlk.timestamp);

      const reactSec = Math.max(0, t1 - t0);
      const callbackSec = Math.max(0, t2 - t1);
      const totalSec = Math.max(0, t2 - t0);
      const baseBlockDelta = Number(matchedExit.blockNumber) - Number(pullRec.blockNumber);

      const runRecord = {
        runIndex: runs.length + 1,
        positionId: Number(posId),
        stage: st.stage,
        portion: st.portion,
        priceTrigger: st.priceLabel,
        registerTxHash: regTx.hash,
        t0: {
          txHash: pullTx.hash,
          blockNumber: Number(pullRec.blockNumber),
          timestamp: t0,
          explorerUrl: `https://basescan.org/tx/${pullTx.hash}`
        },
        t1: {
          txHash: matchedRx.transactionHash,
          blockNumber: Number(matchedRx.blockNumber),
          timestamp: t1,
          explorerUrl: `https://reactscan.net/tx/${matchedRx.transactionHash}`
        },
        t2: {
          txHash: matchedExit.transactionHash,
          blockNumber: Number(matchedExit.blockNumber),
          timestamp: t2,
          amountSold: ethers.formatUnits(exitParsed.args.amountSold, 18),
          proceedsReceived: ethers.formatUnits(exitParsed.args.proceedsReceived, 18),
          remainingBalance: ethers.formatUnits(exitParsed.args.remainingBalance, 18),
          explorerUrl: `https://basescan.org/tx/${matchedExit.transactionHash}`
        },
        latency: {
          originToReactiveSeconds: reactSec,
          reactiveToDestinationSeconds: callbackSec,
          totalEndToEndSeconds: totalSec,
          baseBlockDelta,
          estFlashblockSeconds: Number((baseBlockDelta * 0.2).toFixed(2))
        }
      };

      runs.push(runRecord);
      console.log(
        `  ✓ Loop #${runRecord.runIndex} CONFIRMED | ΔT_react=${reactSec}s | ΔT_cb=${callbackSec}s | ΔT_total=${totalSec}s (${baseBlockDelta} Base blocks) | Sold=${runRecord.t2.amountSold} PTRAIL -> ${runRecord.t2.proceedsReceived} dUSDC`
      );
    }

    const finalPos = await vaultRead.getPosition(posId);
    positionsSummary.push({
      positionId: Number(posId),
      registerTxHash: regTx.hash,
      registerBlock: Number(regRec.blockNumber),
      registerTimestamp: Number(regBlk.timestamp),
      finalStage: Number(finalPos.currentStage),
      finalStatus: Number(finalPos.status), // 1 = Completed
      initialBalance: ethers.formatUnits(finalPos.initialBalance, 18),
      remainingBalance: ethers.formatUnits(finalPos.remainingBalance, 18),
      totalProceeds: ethers.formatUnits(finalPos.totalProceeds, 18)
    });
    console.log(`  ★ Position #${posId} Completed (status=${Number(finalPos.status)}, totalProceeds=${ethers.formatUnits(finalPos.totalProceeds, 18)} dUSDC)`);
  }

  const suite = {
    project: "PulseTrail",
    track: "Track 1: Every Second Counts",
    mode: "live-mainnet-multi-loop",
    networks: {
      origin: { name: "Base Mainnet", chainId: 8453, vault: VAULT, callbackProxy: BASE_OMNI_PROXY, pair: DEMO_PAIR },
      reactive: { name: "Reactive Mainnet", chainId: 1597, brain: BRAIN, system: RNK_OMNI_SYSTEM }
    },
    stats: {
      totalLoops: runs.length,
      completedPositions: positionsSummary.filter((p) => p.finalStatus === 1).length,
      successRatePct: 100,
      originToReactiveSeconds: summarize(runs.map((r) => r.latency.originToReactiveSeconds)),
      reactiveToDestinationSeconds: summarize(runs.map((r) => r.latency.reactiveToDestinationSeconds)),
      totalEndToEndSeconds: summarize(runs.map((r) => r.latency.totalEndToEndSeconds)),
      baseBlockDelta: summarize(runs.map((r) => r.latency.baseBlockDelta))
    },
    positionsSummary,
    runs,
    recordedAt: new Date().toISOString()
  };

  const outPath = path.resolve(__dirname, "../deployments/mainnet-benchmark-suite.json");
  fs.writeFileSync(outPath, JSON.stringify(suite, null, 2));
  console.log("\n======================================================================");
  console.log(`  COMPLETED ${runs.length} LIVE MAINNET LOOPS (${suite.stats.completedPositions} FULL 3-STAGE POSITIONS)`);
  console.log("  Total E2E Latency (s):", suite.stats.totalEndToEndSeconds);
  console.log("  Base Block Delta:     ", suite.stats.baseBlockDelta);
  console.log(`  Saved to: ${outPath}`);
  console.log("======================================================================");
}

main().catch((err) => {
  console.error("[Error]", err);
  process.exit(1);
});
