# PulseTrail — Cross-Chain Latency Benchmark Report

> **Hackathon Track:** Reactive Omni Buildathon — **Track 1: *Every Second Counts***  
> **Networks:** **Base Mainnet (`8453`)** (~200ms Flashblocks) $\leftrightarrow$ **Reactive Mainnet (`1597`)** (~1.0s Blocks)

---

## 1. Deployed Mainnet Contract Topology

| Component | Network | Chain ID | Address | Explorer Link |
| :--- | :--- | :---: | :--- | :--- |
| **PulseTrailCallback (Vault & Executor)** | Base Mainnet | `8453` | `0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51` | [View on BaseScan](https://basescan.org/address/0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51) |
| **Official Reactive Omni Callback Proxy** | Base Mainnet | `8453` | `0xCc780DdE33f56f55dE778D42c930959374a4a068` | [View on BaseScan](https://basescan.org/address/0xCc780DdE33f56f55dE778D42c930959374a4a068) |
| **Monitored Uniswap V2 Pair** | Base Mainnet | `8453` | `0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394` | [View on BaseScan](https://basescan.org/address/0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394) |
| **PulseTrailReactive (State Machine Brain)** | Reactive Mainnet | `1597` | `0x72B383108B3EB50EBE0F390818dE72fedb121769` | [View on Reactscan](https://reactscan.net/address/0x72B383108B3EB50EBE0F390818dE72fedb121769) |

---

## 2. Verifiable Cross-Chain Protection Loop ($T_0 \rightarrow T_1 \rightarrow T_2$)

| Phase | Chain | Event / Action | Block Number | Timestamp (UTC) | Transaction Hash |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **0. Setup** | Base Mainnet (`8453`) | `PositionRegistered` | `65057806` | `1796201936` | [`0x718c01c2...0cb155a6`](https://basescan.org/tx/0x718c01c219e98ab3692b75193945be54e3df76ff2eed82d46f55286b0cb155a6) |
| **$T_0$: Origin Event** | Base Mainnet (`8453`) | `Sync(uint112,uint112)` (Pullback Breach) | `65057919` | `1796201959` | [`0xb418941a...104fd0f6`](https://basescan.org/tx/0xb418941ae8639c6b3dc9ffbb223d0f6cd22c765605f155ddcfa6af46104fd0f6) |
| **$T_1$: Reactive Brain** | Reactive Mainnet (`1597`) | `react()` $\rightarrow$ `StageTriggered` + `Callback` | `11139326` | `1796201959` | [`0x7a2e9555...06c3ceb5`](https://reactscan.net/tx/0x7a2e9555534886e8ca7bb1f2707582c707804e260d301590aa31fd3706c3ceb5) |
| **$T_2$: Destination Swap** | Base Mainnet (`8453`) | `executeStageExit()` $\rightarrow$ `StageExitExecuted` | `65057926` | `1796201960` | [`0xf4fb7353...3d04fe32`](https://basescan.org/tx/0xf4fb73530100146b565dce5c34fbd5f4b69ab4ab46cb90d28064b5af3d04fe32) |

---

## 3. Measured Latency Breakdown

| Segment | Formula | Measured Latency | Architectural Driver |
| :--- | :---: | :---: | :--- |
| **Detection & Reaction Latency** | $\Delta T_{\text{react}} = T_1 - T_0$ | **`0.00 s`** | Base Mainnet ~200ms block emission $\rightarrow$ Reactive Mainnet ~1.0s ReactVM execution |
| **Callback Delivery Latency** | $\Delta T_{\text{callback}} = T_2 - T_1$ | **`1.00 s`** | Reactive Omni `requestCallbackV_1_0` relay $\rightarrow$ Base Omni Callback Proxy (`0xCc780D...a068`) execution |
| **Total End-to-End Protection Loop** | $\Delta T_{\text{total}} = T_2 - T_0$ | **`1.00 s`** | Complete autonomous protection from pool `Sync` breach to USDC proceeds in trader wallet |

---

## 4. Why Sub-Second Base Blocks + ~1s Reactive Omni Blocks Matter

| Architecture | Origin Block Cadence | Reactive / Keeper Cadence | Typical End-to-End Stop Execution | Vulnerability to Memecoin Flash Wicks |
| :--- | :---: | :---: | :---: | :--- |
| **Legacy L1 Stop-Loss Bots** | ~12.0s | ~12.0s polling | `24.0s – 36.0s` | Severe price gap slippage; 50+ trades execute before stop lands |
| **Pre-Omni Reactive (~7s Blocks)** | ~2.0s | ~7.0s blocks | `9.0s – 16.0s` | Misses intra-block HWM peaks and lags behind violent pullbacks |
| **PulseTrail on Base + Reactive Omni** | **~200ms** | **~1.0s** | **`~1.0s`** | Captures every peak for HWM ratcheting, widens trail dynamically via 8-tick volatility buffer, and scales out in 3 stages |
