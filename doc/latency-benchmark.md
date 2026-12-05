# PulseTrail — Cross-Chain Latency & Multi-Loop Benchmark Report

> **Hackathon Track:** Reactive Omni Buildathon — **Track 1: *Every Second Counts***  
> **Networks:** **Base Mainnet (`8453`)** (~200ms Flashblocks) $\leftrightarrow$ **Reactive Mainnet (`1597`)** (~1.0s Blocks)  
> **Sample Size:** **13 Live Mainnet Callback Loops** (**4 Complete 3-Stage Lifecycles**, **100% Execution Success Rate**)

---

## 1. Deployed Reactive Omni Mainnet Contract Topology

| Component | Network | Chain ID | Address | Explorer Link |
| :--- | :--- | :---: | :--- | :--- |
| **PulseTrailCallback (Omni Vault & Executor)** | Base Mainnet | `8453` | `0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51` | [View on BaseScan](https://basescan.org/address/0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51) |
| **Official Reactive Omni Callback Proxy** | Base Mainnet | `8453` | `0xCc780DdE33f56f55dE778D42c930959374a4a068` | [View on BaseScan](https://basescan.org/address/0xCc780DdE33f56f55dE778D42c930959374a4a068) |
| **Monitored Uniswap V2 Pair (PTRAIL/dUSDC)** | Base Mainnet | `8453` | `0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394` | [View on BaseScan](https://basescan.org/address/0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394) |
| **PulseTrailReactive (Omni Brain)** | Reactive Mainnet | `1597` | `0x72B383108B3EB50EBE0F390818dE72fedb121769` | [View on ReactScan](https://reactscan.net/address/0x72B383108B3EB50EBE0F390818dE72fedb121769) |
| **Official Reactive Omni `SYSTEM`** | Reactive Mainnet | `1597` | `0x8888888888888888888888888888888888888888` | [View on ReactScan](https://reactscan.net/address/0x8888888888888888888888888888888888888888) |

---

## 2. Multi-Loop Statistical Summary (13 Live Mainnet Runs)

Every run below is a real, on-chain Base Mainnet (`8453`) $\rightarrow$ Reactive Mainnet (`1597`) $\rightarrow$ Base Mainnet (`8453`) callback swap recorded in [deployments/mainnet-benchmark-suite.json](../deployments/mainnet-benchmark-suite.json).

| Metric | Count ($N$) | Min | Median ($p50$) | Mean | $p95$ | Max |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Detection & Reaction ($\Delta T_{\text{react}} = T_1 - T_0$)** | `13` | `0s` | **`0s`** | `0s` | `0s` | `0s` |
| **Callback Delivery ($\Delta T_{\text{callback}} = T_2 - T_1$)** | `13` | `1s` | **`2s`** | `3s` | `8s` | `14s` |
| **Total End-to-End ($\Delta T_{\text{total}} = T_2 - T_0$)** | `13` | `1s` | **`2s`** | `2.769s` | `8s` | `14s` |
| **Base Block Delta ($B_2 - B_0$)** | `13` | `5 blks` | **`8 blks`** | `14 blks` | `40.6 blks` | `73 blks` |

---

## 3. Head-to-Head Benchmark: PulseTrail (Reactive Omni) vs. Polling Keeper

Measured against a live Base Mainnet polling keeper baseline (`scripts/benchmark-polling-keeper.js` measuring real `getBlockNumber()` + `getReserves()` RPC round-trips across 6 samples + polling interval wait + 1 Base block confirmation):

| Execution Architecture | Median ($p50$) | $p95$ | Min – Max | Speedup vs. Keeper | Off-Chain Infra | Custody Risk |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **PulseTrail (Reactive Omni)** | **`2.00s`** | **`8.00s`** | `1.00s – 14.00s` | **Baseline Winner** | **None (100% On-Chain)** | **Zero (Non-Custodial)** |
| **Fast Polling Keeper (5s)** | `5.735s` | `6.729s` | `3.66s – 6.81s` | **`2.87x` slower** | Server + RPC + Cron | Hot Private Key |
| **Standard Polling Keeper (12s)** | `9.83s` | `12.941s` | `4.92s – 13.18s` | **`4.92x` slower** | Server + RPC + Cron | Hot Private Key |

---

## 4. Complete 3-Stage Laddered Exit Verification (4 Full Positions)

Each position below completed all 3 autonomous partial exits (**40% → 30% → 30%**) from `Active` to `Completed` (`status = 1`, `remainingBalance = 0`):

| Position ID | Initial Escrowed | Final Stage | Final Status | Remaining Balance | Total Proceeds Settled |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **#4** | `5000.0 PTRAIL` | Stage 3 (3/3) | `Completed (1)` | `0.0 PTRAIL` | **`6000.0 dUSDC`** |
| **#5** | `5000.0 PTRAIL` | Stage 3 (3/3) | `Completed (1)` | `0.0 PTRAIL` | **`6000.0 dUSDC`** |
| **#6** | `5000.0 PTRAIL` | Stage 3 (3/3) | `Completed (1)` | `0.0 PTRAIL` | **`6000.0 dUSDC`** |
| **#7** | `5000.0 PTRAIL` | Stage 3 (3/3) | `Completed (1)` | `0.0 PTRAIL` | **`6000.0 dUSDC`** |

---

## 5. All 13 Live Mainnet Callback Loops (On-Chain Proof Table)

| # | Pos / Stage | $T_0$ Origin Sync (Base `8453`) | $T_1$ Reactive Omni (RNK `1597`) | $T_2$ Callback Swap (Base `8453`) | $\Delta T_{\text{total}}$ | Base $\Delta$ Blks | Proceeds |
| :---: | :---: | :--- | :--- | :--- | :---: | :---: | :---: |
| 1 | #2 · S1 (40%) | [`0xb418941a...4fd0f6`](https://basescan.org/tx/0xb418941ae8639c6b3dc9ffbb223d0f6cd22c765605f155ddcfa6af46104fd0f6) (#65057919) | [`0x7a2e9555...c3ceb5`](https://reactscan.net/tx/0x7a2e9555534886e8ca7bb1f2707582c707804e260d301590aa31fd3706c3ceb5) (#11139326) | [`0xf4fb7353...04fe32`](https://basescan.org/tx/0xf4fb73530100146b565dce5c34fbd5f4b69ab4ab46cb90d28064b5af3d04fe32) (#65057926) | **`1s`** | `7` | `5280.0 dUSDC` |
| 2 | #4 · S1 (40%) | [`0x678fac9a...09fafd`](https://basescan.org/tx/0x678fac9a27cd9af9a5a482fc13edf7957e4fae76c8d23c4890da05d44309fafd) (#66504327) | [`0x8dbb793f...616cf0`](https://reactscan.net/tx/0x8dbb793ff2446b5c3a97748e69f836e1392841458b262eee009876e506616cf0) (#11504214) | [`0xffbd29a2...3b019d`](https://basescan.org/tx/0xffbd29a27c785cb5132093646ec114f1093ce71d173e80274ef2c703db3b019d) (#66504333) | **`1s`** | `6` | `2640.0 dUSDC` |
| 3 | #4 · S2 (30%) | [`0x4d9a0c2e...d10b06`](https://basescan.org/tx/0x4d9a0c2e9b875f5ad63861c9c08eda3e45185276221bb6228e509fc7fad10b06) (#66504400) | [`0xc750cd70...44107e`](https://reactscan.net/tx/0xc750cd706ea00c895a0e1083612c7cd0a1dd377207c63d216c9f4f6ef544107e) (#11504232) | [`0xa9ca43fe...6138ba`](https://basescan.org/tx/0xa9ca43fe326cba145b46245b3f4bf70694897bf4b18f23b5c50a4d22bd6138ba) (#66504405) | **`1s`** | `5` | `1770.0 dUSDC` |
| 4 | #4 · S3 (30%) | [`0x7a03b361...be9b47`](https://basescan.org/tx/0x7a03b36161576b34840f25cb6b9a7999a89176b2792217298e0aaa4949be9b47) (#66504475) | [`0xc9999cee...b046c5`](https://reactscan.net/tx/0xc9999cee0b64e1ab0d6828327e25388ffbc56996ea5fe8cfd0006229e7b046c5) (#11504251) | [`0xf32f842b...09ad73`](https://basescan.org/tx/0xf32f842b4059b543e576de1550405ced7ba6628f129d2067fd8c3ad5f909ad73) (#66504483) | **`2s`** | `8` | `1590.0 dUSDC` |
| 5 | #5 · S1 (40%) | [`0xa853f6ca...f53c18`](https://basescan.org/tx/0xa853f6ca4d35b46ccf40582d7600a51dc15dcc71c10b303e11bb032384f53c18) (#66504808) | [`0x02d69455...8cb5fb`](https://reactscan.net/tx/0x02d6945565dd905b6fe633a305af3eb15585b7cc7bcf3ef747523affb48cb5fb) (#11504334) | [`0x2bc31db0...e0135d`](https://basescan.org/tx/0x2bc31db03fe05c85cdf8a4262dad42f96b094b18d1c2cc7818c8b8ce30e0135d) (#66504820) | **`2s`** | `12` | `2640.0 dUSDC` |
| 6 | #5 · S2 (30%) | [`0xb3a43fe4...97aa6a`](https://basescan.org/tx/0xb3a43fe411248c6a7a3c935330dbdb355290b4f97cf466b9685e9a9b1e97aa6a) (#66504994) | [`0x5e4a5441...1fd0f3`](https://reactscan.net/tx/0x5e4a5441bcee1a421fca1e1bcba17f0d760c9d3683a3d2a732369ac5401fd0f3) (#11504380) | [`0x3ac168dc...f45938`](https://basescan.org/tx/0x3ac168dcd13a0a9e214de263a4a4b4c3dfa6dc562703d738c7b69d5b93f45938) (#66505013) | **`4s`** | `19` | `1770.0 dUSDC` |
| 7 | #5 · S3 (30%) | [`0x0d77592c...2be60b`](https://basescan.org/tx/0x0d77592c5e51388fa056c72e7c8432a7e0385bb7d6f52ef663d037b0cf2be60b) (#66505158) | [`0xf96ac5b6...7ab26e`](https://reactscan.net/tx/0xf96ac5b6a6a9a5e99f04fa95d2cc06b458420b679ca66aedc35aecfbe57ab26e) (#11504420) | [`0x87b73f67...e0a80a`](https://basescan.org/tx/0x87b73f671a53782b3e2cdf68e56dd610c44a21781bf6fc9084278df6c6e0a80a) (#66505231) | **`14s`** | `73` | `1590.0 dUSDC` |
| 8 | #6 · S1 (40%) | [`0xb3f52b69...1c5a10`](https://basescan.org/tx/0xb3f52b691a86d269ccdff8cc21b9dce20d10cd81a400d00749f86428511c5a10) (#66509572) | [`0x04c56464...6db506`](https://reactscan.net/tx/0x04c56464e9a81db7100a240effa983488b4d55238f55d2e9f13eabbae06db506) (#11505531) | [`0x130779cb...b21728`](https://basescan.org/tx/0x130779cb8b68e499d1d495ac7ef069fda4421fa54820b8345852fa0ed2b21728) (#66509581) | **`1s`** | `9` | `2640.0 dUSDC` |
| 9 | #6 · S2 (30%) | [`0xeaaf6106...dca6ae`](https://basescan.org/tx/0xeaaf6106657c0b0df1536a4ae42aa259531597e74838005aafb317d2c9dca6ae) (#66511095) | [`0xe112c825...c31da9`](https://reactscan.net/tx/0xe112c825698ef6781232842329e1c38c41bb1755dcfc7bc08ca6149f98c31da9) (#11505914) | [`0x85041a0e...f9a1af`](https://basescan.org/tx/0x85041a0ea3b88f4c7eecac96079496aa25ecf8cf19d0d3889d29fee765f9a1af) (#66511102) | **`2s`** | `7` | `1770.0 dUSDC` |
| 10 | #6 · S3 (30%) | [`0x0db9722c...11dc96`](https://basescan.org/tx/0x0db9722c0c433ea8cd3875c1e3b9875d4ecce75fca948cb0f279f2559411dc96) (#66511165) | [`0x5f0edcfd...a15834`](https://reactscan.net/tx/0x5f0edcfd5f91ceed459dd90327f5cc3c1228bc364056a7a20670579daaa15834) (#11505932) | [`0x6475db53...adf8dc`](https://basescan.org/tx/0x6475db53ffba3a6a64faccbdb2dc5b4e6b14e49162a668279fa78d4556adf8dc) (#66511180) | **`3s`** | `15` | `1590.0 dUSDC` |
| 11 | #7 · S1 (40%) | [`0x76017bdb...8b27da`](https://basescan.org/tx/0x76017bdbe5bea0bba24806b2ab3f0441f9da53135d2abb39f96a5fab4f8b27da) (#66511473) | [`0xbd845e16...62d147`](https://reactscan.net/tx/0xbd845e16f4a855c7c78525d624c28e1cc3f6dccb0502f01b36f84abd9d62d147) (#11506009) | [`0x5e4d6d86...51ba41`](https://basescan.org/tx/0x5e4d6d861e85a7531c1f8eb7526cb831d2a1d87a780c6f83b7768c5b2e51ba41) (#66511482) | **`2s`** | `9` | `2640.0 dUSDC` |
| 12 | #7 · S2 (30%) | [`0x747f9cc8...9e1f60`](https://basescan.org/tx/0x747f9cc8dfcfbd05515754fe3bf31111486f9202683a7068ad17b1a2af9e1f60) (#66511589) | [`0x6c8a1194...f690c2`](https://reactscan.net/tx/0x6c8a1194d157e6328593077bd3fec34e0701b8b2c93598499f793d30f4f690c2) (#11506038) | [`0xad8d0990...3858b6`](https://basescan.org/tx/0xad8d0990d20e80d2fdae3283795a5a2362f1c4c4a9fbb657dbd7ae74b93858b6) (#66511595) | **`1s`** | `6` | `1770.0 dUSDC` |
| 13 | #7 · S3 (30%) | [`0x6f5d8647...e362df`](https://basescan.org/tx/0x6f5d8647da87427f8af89efca4645df4869e7e4e050449575eaeec544de362df) (#66511656) | [`0x665ceb96...a96eed`](https://reactscan.net/tx/0x665ceb96dc504555677b97f39978c64d1084869e271bf329963a900d64a96eed) (#11506055) | [`0x903e47cb...a43792`](https://basescan.org/tx/0x903e47cbd975e0d142deee0bb6a783cca2b7dc10a66187547e238309a5a43792) (#66511662) | **`2s`** | `6` | `1590.0 dUSDC` |

---

## 6. How Latency Was Measured

1. **Origin Trigger ($T_0$):** `scripts/benchmark-mainnet-loops.js` submits a pool reserve update on Base Mainnet (`8453`) breaching the position's volatility-adjusted trailing stop, and reads `block.timestamp` from the confirmed `Sync` receipt.
2. **Reactive Evaluation ($T_1$):** Reactive Omni (`1597`) executes `PulseTrailReactive.react()`, updates the 8-tick volatility buffer and stage state machine atomically, emits `StageTriggered`, and invokes `SYSTEM.requestCallbackV_1_0`. `block.timestamp` is read from the confirmed Reactive Mainnet log receipt.
3. **Destination Swap ($T_2$):** Base Omni Callback Proxy (`0xCc78...068`) executes `PulseTrailCallback.executeStageExit(...)` on Base Mainnet (`8453`), swapping the stage tranche via Uniswap V2 and emitting `StageExitExecuted`. `block.timestamp` and `blockNumber` are read from the confirmed Base receipt.
4. **Statistical Aggregation:** Sample `min`, `p50` (median), `mean`, `p95`, and `max` are computed across all **13** consecutive live runs with zero cherry-picking or excluded outliers.
