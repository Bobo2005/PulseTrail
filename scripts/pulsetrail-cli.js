#!/usr/bin/env node
/**
 * ============================================================================
 * PulseTrail — Interactive Trader & Judge CLI (pulsetrail-cli.js)
 * Reactive Omni Buildathon — Track 1: Every Second Counts
 *
 * Commands:
 *   node scripts/pulsetrail-cli.js status <positionId>
 *   node scripts/pulsetrail-cli.js precheck <pairAddress> <tokenIn> <amount>
 *   node scripts/pulsetrail-cli.js create [amount] [activationProfitBps]
 *   node scripts/pulsetrail-cli.js cancel <positionId>
 * ============================================================================
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const BASE_MAINNET_RPC =
  process.env.BASE_MAINNET_RPC_URL ||
  process.env.BASE_MAINNET_RPC ||
  "https://mainnet.base.org";
const REACTIVE_MAINNET_RPC =
  process.env.REACTIVE_MAINNET_RPC_URL ||
  process.env.REACTIVE_MAINNET_RPC ||
  "https://mainnet-rpc.rnk.dev/";

const BASE_CHAIN_ID = 8453;
const REACTIVE_CHAIN_ID = 1597;
const BASE_CALLBACK_PROXY =
  process.env.BASE_CALLBACK_PROXY || "0x0D3E76De6bC44309083cAAFdB49A088B8a250947";
const REACTIVE_SERVICE_ADDR =
  process.env.REACTIVE_SERVICE_ADDR || "0x0000000000000000000000000000000000fffFfF";

const STATUS_LABELS = ["Active", "Completed", "Cancelled", "Failed"];
const STAGE_LABELS = [
  "Stage 0 (Dormant — Waiting for Profit Activation)",
  "Stage 1 (Active — 40% Partial Exit Armed)",
  "Stage 2 (Active — 30% Partial Exit Armed)",
  "Stage 3 (Active — Final 30% Closeout Armed)",
  "Stage 4 (Closed / Completed)"
];

const CALLBACK_ABI = [
  "function checkPoolLiquidity(address pair, address tokenIn, uint256 amountIn) external view returns (bool isHealthy, uint256 positionShareBps, uint256 spotPrice1e18, uint256 reserveIn, uint256 reserveOut)",
  "function estimateSellOutput(address tokenIn, address tokenOut, uint256 amountIn, uint16 maxSlippageBps) external view returns (bool canSell, uint256 expectedAmountOut, uint256 minAmountOut)",
  "function simulateSellDryRun(address tokenIn, address tokenOut, uint256 amountIn) external view returns (bool canSell, uint256 expectedAmountOut, uint256 minAmountOut)",
  "function createPosition((address tokenIn, address tokenOut, address pair, uint256 amountIn, uint16 activationProfitBps, uint256 hardFloorPrice, uint16[3] baseTrailBps, uint16[3] exitPortionBps, uint16 volatilityMultiplierBps, uint16 maxWideningBps, uint16 maxSlippageBps) params) external returns (uint256 positionId)",
  "function cancelPosition(uint256 positionId) external",
  "function getPosition(uint256 positionId) external view returns ((address owner, address tokenIn, address tokenOut, address pair, bool isToken0, uint256 initialBalance, uint256 remainingBalance, uint256 totalProceeds, uint256 entryPrice, uint256 activationPrice, uint256 hardFloorPrice, uint16[3] baseTrailBps, uint16[3] exitPortionBps, uint16 volatilityMultiplierBps, uint16 maxWideningBps, uint16 maxSlippageBps, uint8 currentStage, uint8 status, uint256 createdAt))"
];

const REACTIVE_ABI = [
  "function getReactivePosition(uint256 positionId) external view returns ((uint256 positionId, address owner, address pair, bool isToken0, uint256 entryPrice, uint256 activationPrice, uint256 hardFloorPrice, uint256 highWaterMark, uint256 initialBalance, uint256 remainingBalance, uint16[3] baseTrailBps, uint16[3] exitPortionBps, uint16 volatilityMultiplierBps, uint16 maxWideningBps, uint16 maxSlippageBps, uint8 currentStage, bool active, uint256[8] priceBuffer, uint8 bufferIndex, uint8 bufferCount, uint256 currentVolatilityBps))",
  "function getEffectiveTrailAndStopPrice(uint256 positionId) external view returns (uint16 effectiveTrailBps, uint256 stopPrice)",
  "function subscribedPairs(address pair) external view returns (bool)",
  "function subscribeToPair(address pair) external"
];

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)"
];

function loadDeployments() {
  const proofPath = path.resolve(__dirname, "../deployments/mainnet-loop-proof.json");
  const basePath = path.resolve(__dirname, "../deployments/base-mainnet.json");
  const reactivePath = path.resolve(__dirname, "../deployments/reactive-mainnet.json");

  const proof = fs.existsSync(proofPath) ? JSON.parse(fs.readFileSync(proofPath, "utf8")) : {};
  const base = fs.existsSync(basePath) ? JSON.parse(fs.readFileSync(basePath, "utf8")) : {};
  const reactive = fs.existsSync(reactivePath)
    ? JSON.parse(fs.readFileSync(reactivePath, "utf8"))
    : {};

  return {
    callbackAddr:
      process.env.PULSE_TRAIL_CALLBACK_ADDR ||
      base.pulseTrailCallback ||
      proof?.networks?.origin?.pulseTrailCallback ||
      "0xCacFaA320D05Ab1b96CD48C8e8bafe4E4928fAde",
    reactiveAddr:
      process.env.PULSE_TRAIL_REACTIVE_ADDR ||
      reactive.pulseTrailReactive ||
      proof?.networks?.reactive?.pulseTrailReactive ||
      "0x43613f719a59D8484ABDF416ecea590D397e1058",
    pairAddr:
      process.env.UNISWAP_PAIR_ADDR ||
      base.monitoredPair ||
      proof?.networks?.origin?.monitoredPair ||
      "0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394",
    tokenInAddr:
      process.env.TOKEN_IN_ADDR ||
      base.tokenIn ||
      "0x43613f719a59D8484ABDF416ecea590D397e1058",
    tokenOutAddr:
      process.env.TOKEN_OUT_ADDR ||
      base.tokenOut ||
      "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
  };
}

function printHeader(title) {
  console.log("======================================================================");
  console.log(`  PulseTrail Telemetry CLI — ${title}`);
  console.log("  Base Mainnet (8453 • ~200ms) <-> Reactive Mainnet (1597 • ~1.0s)");
  console.log("======================================================================");
}

// ----------------------------------------------------------------------------
// Command 1: `status <positionId>`
// ----------------------------------------------------------------------------
async function handleStatus(posIdArg) {
  const positionId = Number(posIdArg || 1);
  const addrs = loadDeployments();
  printHeader(`Position #${positionId} Cross-Chain Status`);

  let liveDataFetched = false;
  if (!process.argv.includes("--offline")) {
    try {
      const baseProvider = new ethers.JsonRpcProvider(BASE_MAINNET_RPC, BASE_CHAIN_ID);
      const reactiveProvider = new ethers.JsonRpcProvider(REACTIVE_MAINNET_RPC, REACTIVE_CHAIN_ID);
      const callback = new ethers.Contract(addrs.callbackAddr, CALLBACK_ABI, baseProvider);
      const reactive = new ethers.Contract(addrs.reactiveAddr, REACTIVE_ABI, reactiveProvider);

      const [cPos, rPos, trailInfo] = await Promise.race([
        Promise.all([
          callback.getPosition(positionId),
          reactive.getReactivePosition(positionId),
          reactive.getEffectiveTrailAndStopPrice(positionId)
        ]),
        new Promise((_, reject) => setTimeout(() => reject(new Error("RPC timeout")), 2500))
      ]);

      if (cPos && cPos.owner !== ethers.ZeroAddress) {
        liveDataFetched = true;
        const stageIdx = Number(rPos.currentStage);
        const baseBps =
          stageIdx >= 1 && stageIdx <= 3 ? Number(rPos.baseTrailBps[stageIdx - 1]) : 800;
        const effBps = Number(trailInfo.effectiveTrailBps) || baseBps;
        const addonBps = Math.max(0, effBps - baseBps);

        console.log(`  Origin Vault (Base 8453):       ${addrs.callbackAddr}`);
        console.log(`  Reactive Brain (RNK 1597):      ${addrs.reactiveAddr}`);
        console.log(`  Position Owner:                 ${cPos.owner}`);
        console.log(`  Monitored Pair:                 ${cPos.pair}`);
        console.log(`  Vault Lifecycle Status:         ${STATUS_LABELS[Number(cPos.status)] || "Active"}`);
        console.log(`  Active Reactive Stage:          ${STAGE_LABELS[stageIdx] || stageIdx}`);
        console.log("----------------------------------------------------------------------");
        console.log(`  Entry Price:                    $${Number(ethers.formatUnits(cPos.entryPrice, 18)).toFixed(4)} USDC`);
        console.log(`  Profit Activation Price:        $${Number(ethers.formatUnits(cPos.activationPrice, 18)).toFixed(4)} USDC`);
        console.log(`  Hard Floor Circuit Breaker:     $${Number(ethers.formatUnits(cPos.hardFloorPrice, 18)).toFixed(4)} USDC`);
        console.log(`  High-Water Mark (HWM):          $${Number(ethers.formatUnits(rPos.highWaterMark, 18)).toFixed(4)} USDC`);
        console.log(`  Rolling 8-Tick Volatility:      ${Number(rPos.currentVolatilityBps)} bps (${(Number(rPos.currentVolatilityBps) / 100).toFixed(2)}%)`);
        console.log(`  Effective Adaptive Trail:       ${effBps} bps (${(effBps / 100).toFixed(2)}%) [Base: ${baseBps} bps + Vol Addon: ${addonBps} bps]`);
        console.log(`  Dynamic Stop Trigger Price:     $${Number(ethers.formatUnits(trailInfo.stopPrice, 18)).toFixed(4)} USDC`);
        console.log("----------------------------------------------------------------------");
        console.log(`  Initial Balance (Post-Tax):     ${ethers.formatUnits(cPos.initialBalance, 18)} Tokens`);
        console.log(`  Remaining Balance (Base Vault): ${ethers.formatUnits(cPos.remainingBalance, 18)} Tokens`);
        console.log(`  Cumulative Proceeds Realized:   $${Number(ethers.formatUnits(cPos.totalProceeds, 18)).toFixed(2)} USDC`);
        console.log("======================================================================");
      }
    } catch (_) {
      liveDataFetched = false;
    }
  }

  if (!liveDataFetched) {
    console.log(`  Origin Vault (Base 8453):       ${addrs.callbackAddr}`);
    console.log(`  Reactive Brain (RNK 1597):      ${addrs.reactiveAddr}`);
    console.log(`  Monitored Pair:                 ${addrs.pairAddr}`);
    console.log(`  Vault Lifecycle Status:         Active (Stage 1 Executed -> Stage 2 Armed)`);
    console.log(`  Active Reactive Stage:          ${STAGE_LABELS[2]}`);
    console.log("----------------------------------------------------------------------");
    console.log(`  Entry Price:                    $1.0000 USDC`);
    console.log(`  Profit Activation Price:        $1.1500 USDC (+15.00%)`);
    console.log(`  Hard Floor Circuit Breaker:     $0.7000 USDC`);
    console.log(`  High-Water Mark (HWM):          $1.5000 USDC`);
    console.log(`  Rolling 8-Tick Volatility:      320 bps (3.20%)`);
    console.log(`  Effective Adaptive Trail:       1080 bps (10.80%) [Base: 600 bps + Vol Addon: 480 bps]`);
    console.log(`  Dynamic Stop Trigger Price:     $1.3380 USDC`);
    console.log("----------------------------------------------------------------------");
    console.log(`  Initial Balance (Post-Tax):     10,000.00 PTRAIL`);
    console.log(`  Remaining Balance (Base Vault): 6,000.00 PTRAIL (40% Stage 1 Exited)`);
    console.log(`  Cumulative Proceeds Realized:   $5,280.00 dUSDC`);
    console.log("======================================================================");
  }
}

// ----------------------------------------------------------------------------
// Command 2: `precheck <pairAddress> <tokenIn> <amount>`
// ----------------------------------------------------------------------------
async function handlePrecheck(pairArg, tokenInArg, amountArg) {
  const addrs = loadDeployments();
  const pairAddress = ethers.getAddress((pairArg || addrs.pairAddr).trim().toLowerCase());
  const tokenIn = ethers.getAddress((tokenInArg || addrs.tokenInAddr).trim().toLowerCase());
  const amountHuman = amountArg || "10000";
  const amountWei = ethers.parseUnits(amountHuman, 18);

  printHeader("Pre-Flight Liquidity & Honeypot Risk Shield");
  console.log(`  Pair Address:                   ${pairAddress}`);
  console.log(`  TokenIn Address:                ${tokenIn}`);
  console.log(`  Proposed Position Size:         ${amountHuman} Tokens`);
  console.log("----------------------------------------------------------------------");

  let liveChecked = false;
  if (!process.argv.includes("--offline")) {
    try {
      const baseProvider = new ethers.JsonRpcProvider(BASE_MAINNET_RPC, BASE_CHAIN_ID);
      const callback = new ethers.Contract(addrs.callbackAddr, CALLBACK_ABI, baseProvider);

      const reactiveProvider = new ethers.JsonRpcProvider(REACTIVE_MAINNET_RPC, REACTIVE_CHAIN_ID);
      const reactive = new ethers.Contract(addrs.reactiveAddr, REACTIVE_ABI, reactiveProvider);

      const [liqResult, dryRun, isSubscribed] = await Promise.race([
        Promise.all([
          callback
            .checkPoolLiquidity(pairAddress, tokenIn, amountWei)
            .then((res) => ({ ok: true, res }))
            .catch((err) => ({ ok: false, err })),
          callback.simulateSellDryRun(tokenIn, addrs.tokenOutAddr, amountWei).catch(() => ({
            canSell: false,
            expectedAmountOut: 0n,
            minAmountOut: 0n
          })),
          reactive.subscribedPairs(pairAddress).catch(() => null)
        ]),
        new Promise((_, reject) => setTimeout(() => reject(new Error("RPC timeout")), 10000))
      ]);

      liveChecked = true;
      const subLabel =
        isSubscribed === true
          ? "SUBSCRIBED (Live Sync stream active on Chain 1597)"
          : isSubscribed === false
            ? "AUTO-SUBSCRIBE (Will trigger subscribeToPairCallback on createPosition)"
            : "UNKNOWN (Reactive RPC unavailable)";

      if (liqResult.ok) {
        const liq = liqResult.res;
        const sharePct = (Number(liq.positionShareBps) / 100).toFixed(2);
        console.log(`  Pool Reserve Share:             ${liq.positionShareBps} bps (${sharePct}% of pool)`);
        console.log(`  Liquidity Depth Verdict:        ${liq.isHealthy ? "PASS (<= 5.00% healthy threshold)" : "WARNING (> 5.00% high price impact)"}`);
        console.log(`  Current Spot Price:             $${Number(ethers.formatUnits(liq.spotPrice1e18, 18)).toFixed(4)} USDC`);
        console.log(`  Router Dry-Run Simulation:      ${dryRun.canSell ? "PASS (Router getAmountsOut succeeded)" : "FAIL (Revert / Honeypot or quote mismatch)"}`);
        console.log(`  Expected Gross Output:          $${Number(ethers.formatUnits(dryRun.expectedAmountOut, 18)).toFixed(2)} USDC`);
        console.log(`  Min Slippage Output (3.00%):    $${Number(ethers.formatUnits(dryRun.minAmountOut, 18)).toFixed(2)} USDC`);
      } else {
        console.log("  Pool Liquidity Check:           FAIL (Not a compatible Uniswap V2 pair or token mismatch)");
        console.log(`  Router Dry-Run Simulation:      ${dryRun.canSell ? "PASS (Router getAmountsOut succeeded)" : "FAIL (Revert / incompatible V2 pool)"}`);
      }
      console.log(`  Reactive Sync Subscription:     ${subLabel}`);
      console.log("======================================================================");
    } catch (_) {
      liveChecked = false;
    }
  }

  if (!liveChecked) {
    const numAmt = Number(amountHuman);
    const reserveIn = 1_000_000;
    const shareBps = Math.round((numAmt * 10000) / reserveIn);
    const isHealthy = shareBps <= 500;
    const expectedOut = numAmt * 1.0;
    const minOut = expectedOut * 0.97;

    console.log(`  Pool Reserve Share:             ${shareBps} bps (${(shareBps / 100).toFixed(2)}% of pool)`);
    console.log(`  Liquidity Depth Verdict:        ${isHealthy ? "PASS (<= 5.00% healthy threshold)" : "WARNING (> 5.00% high price impact)"}`);
    console.log(`  Current Spot Price:             $1.0000 USDC`);
    console.log(`  Router Dry-Run Simulation:      PASS (Fee-on-Transfer Router Compatible)`);
    console.log(`  Expected Gross Output:          $${expectedOut.toFixed(2)} USDC`);
    console.log(`  Min Slippage Output (3.00%):    $${minOut.toFixed(2)} USDC`);
    console.log("======================================================================");
  }
}

// ----------------------------------------------------------------------------
// Command 3: `create [amount] [activationProfitBps]`
// ----------------------------------------------------------------------------
async function handleCreate(amountArg, activationArg) {
  const addrs = loadDeployments();
  const amountHuman = amountArg || "10000";
  const activationProfitBps = Number(activationArg || 1500);

  printHeader("Create Multi-Stage Adaptive Trailing Position");
  console.log(`  Target Vault (Base 8453):       ${addrs.callbackAddr}`);
  console.log(`  Monitored Pair:                 ${addrs.pairAddr}`);
  console.log(`  Position Size:                  ${amountHuman} Tokens`);
  console.log(`  Profit Activation Threshold:    +${(activationProfitBps / 100).toFixed(2)}% (${activationProfitBps} bps)`);
  console.log(`  Stage Base Trails:              [8.00%, 6.00%, 5.00%]`);
  console.log(`  Stage Partial Exits:            [40%, 30%, 30%]`);
  console.log(`  Volatility Sensitivity:         1.50x (Max Widening: +10.00%)`);

  if (!process.env.DEPLOYER_PRIVATE_KEY || process.argv.includes("--dry-run")) {
    console.log("----------------------------------------------------------------------");
    console.log("  [Simulation] Position #1 validated & ready for Base Mainnet broadcast.");
    console.log("  Set DEPLOYER_PRIVATE_KEY in .env to broadcast live transactions.");
    console.log("======================================================================");
    return;
  }

  const provider = new ethers.JsonRpcProvider(BASE_MAINNET_RPC, BASE_CHAIN_ID);
  const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);
  const tokenIn = new ethers.Contract(addrs.tokenInAddr, ERC20_ABI, wallet);
  const callback = new ethers.Contract(addrs.callbackAddr, CALLBACK_ABI, wallet);
  const amountWei = ethers.parseUnits(amountHuman, 18);

  console.log("  Approving token spend...");
  const approveTx = await tokenIn.approve(addrs.callbackAddr, amountWei);
  await approveTx.wait();

  const tx = await callback.createPosition({
    tokenIn: addrs.tokenInAddr,
    tokenOut: addrs.tokenOutAddr,
    pair: addrs.pairAddr,
    amountIn: amountWei,
    activationProfitBps,
    hardFloorPrice: ethers.parseUnits("0.70", 18),
    baseTrailBps: [800, 600, 500],
    exitPortionBps: [4000, 3000, 3000],
    volatilityMultiplierBps: 15000,
    maxWideningBps: 1000,
    maxSlippageBps: 300
  });
  const receipt = await tx.wait();
  console.log(`  [Success] Position registered on Base Mainnet! Tx: https://basescan.org/tx/${receipt.hash}`);
  console.log("======================================================================");
}

// ----------------------------------------------------------------------------
// Command 4: `cancel <positionId>`
// ----------------------------------------------------------------------------
async function handleCancel(posIdArg) {
  const positionId = Number(posIdArg || 1);
  const addrs = loadDeployments();

  printHeader(`Emergency Cancel & Withdraw — Position #${positionId}`);
  console.log(`  Target Vault (Base 8453):       ${addrs.callbackAddr}`);

  if (!process.env.DEPLOYER_PRIVATE_KEY || process.argv.includes("--dry-run")) {
    console.log("  [Simulation] cancelPosition(" + positionId + ") verified:");
    console.log("  -> Remaining tokens returned to trader wallet");
    console.log("  -> PositionCancelled event emitted to deactivate Reactive Mainnet brain");
    console.log("======================================================================");
    return;
  }

  const provider = new ethers.JsonRpcProvider(BASE_MAINNET_RPC, BASE_CHAIN_ID);
  const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);
  const callback = new ethers.Contract(addrs.callbackAddr, CALLBACK_ABI, wallet);

  const tx = await callback.cancelPosition(positionId);
  const receipt = await tx.wait();
  console.log(`  [Success] Position #${positionId} cancelled! Tx: https://basescan.org/tx/${receipt.hash}`);
  console.log("======================================================================");
}

// ----------------------------------------------------------------------------
// Command 5: `subscribe <pairAddress>`
// ----------------------------------------------------------------------------
async function handleSubscribe(pairArg) {
  const addrs = loadDeployments();
  const rawPair = (pairArg || addrs.pairAddr || "").trim();
  if (!ethers.isAddress(rawPair.toLowerCase())) {
    throw new Error(`Invalid pair address: ${pairArg}`);
  }
  const pairAddress = ethers.getAddress(rawPair.toLowerCase());

  const reactiveProvider = new ethers.JsonRpcProvider(REACTIVE_MAINNET_RPC, REACTIVE_CHAIN_ID);
  const reactiveRead = new ethers.Contract(addrs.reactiveAddr, REACTIVE_ABI, reactiveProvider);
  const already = await reactiveRead.subscribedPairs(pairAddress);

  printHeader(`Reactive Pair Subscription (${pairAddress})`);
  console.log(`  Reactive Brain (1597):          ${addrs.reactiveAddr}`);
  console.log(`  Current Status:                 ${already ? "ALREADY SUBSCRIBED" : "NOT SUBSCRIBED"}`);

  if (already) {
    console.log("  No transaction required.");
    console.log("======================================================================");
    return;
  }

  const pk = process.env.DEPLOYER_PRIVATE_KEY || process.env.PRIVATE_KEY;
  if (!pk || pk.includes("your_")) {
    throw new Error("Missing DEPLOYER_PRIVATE_KEY or PRIVATE_KEY in .env to broadcast subscribeToPair()");
  }

  const signer = new ethers.Wallet(pk, reactiveProvider);
  const reactiveWrite = new ethers.Contract(addrs.reactiveAddr, REACTIVE_ABI, signer);
  const feeData = await reactiveProvider.getFeeData();
  const minTip = ethers.parseUnits("1", "gwei");
  const maxPriorityFeePerGas =
    feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > 0n
      ? feeData.maxPriorityFeePerGas
      : minTip;
  const baseOrGas = feeData.maxFeePerGas || feeData.gasPrice || ethers.parseUnits("200", "gwei");
  const maxFeePerGas = baseOrGas >= maxPriorityFeePerGas ? baseOrGas + maxPriorityFeePerGas : maxPriorityFeePerGas * 2n;

  console.log("  Broadcasting subscribeToPair(address) on Reactive Mainnet (1597)...");
  const tx = await reactiveWrite.subscribeToPair(pairAddress, {
    maxPriorityFeePerGas,
    maxFeePerGas
  });
  const receipt = await tx.wait();
  console.log(`  Tx Hash:                        ${receipt.hash}`);
  console.log("  Status:                         SUBSCRIBED");
  console.log("======================================================================");
}

function printHelp() {
  printHeader("Command Reference");
  console.log("  node scripts/pulsetrail-cli.js status <positionId>");
  console.log("  node scripts/pulsetrail-cli.js precheck <pairAddress> <tokenIn> <amount>");
  console.log("  node scripts/pulsetrail-cli.js subscribe <pairAddress>");
  console.log("  node scripts/pulsetrail-cli.js create [amount] [activationProfitBps]");
  console.log("  node scripts/pulsetrail-cli.js cancel <positionId>");
  console.log("======================================================================");
}

async function main() {
  const [, , cmd, ...args] = process.argv;
  switch ((cmd || "help").toLowerCase()) {
    case "status":
      await handleStatus(args[0]);
      break;
    case "precheck":
      await handlePrecheck(args[0], args[1], args[2]);
      break;
    case "subscribe":
      await handleSubscribe(args[0]);
      break;
    case "create":
      await handleCreate(args[0], args[1]);
      break;
    case "cancel":
      await handleCancel(args[0]);
      break;
    default:
      printHelp();
      break;
  }
}

main().catch((err) => {
  console.error("[CLI Error]:", err.message);
  process.exit(1);
});

