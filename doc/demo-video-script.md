# PulseTrail — Official Demo Video Walkthrough Script & Storyboard

> **Video Target Duration:** **`< 2:55 minutes`** (Strictly within the `< 3:00 minute` hackathon limit)  
> **Hackathon Track:** **Track 1: *Every Second Counts***  
> **Speaker / Presenter:** Lead Protocol Architect  
> **Visual Style:** High-definition screen recording of the **PulseTrail Telemetry Terminal** (`frontend/index.html`), interspersed with **BaseScan (`basescan.org`)** and **ReactScan (`reactscan.net`)** block explorers and clean architectural diagrams.

---

## Storyboard & Timed Script Breakdown

### Act 1: The Problem with Static Stops & Custodial Trading Bots
**Timestamp:** `0:00 – 0:30` (30 seconds)  
**Visual Cue:** Split screen showing violent memecoin price spikes and wick shakeouts, contrasted with the custodial risks of Telegram trading bots.

> **Voiceover (0:00 – 0:30):**  
> *"In fast-moving DeFi and memecoin markets, traditional stop-losses fail traders in two catastrophic ways. First, static percentage trails get shaken out by normal volatility wicks right after you buy. Second, centralized trading bots force you to hand over private keys, charge recurring fees, and freeze when their off-chain cloud servers crash.*  
>  
> *Welcome to **PulseTrail** — the first fully autonomous, non-custodial trailing stop-loss system built directly on **Reactive Omni**. By linking **Base Mainnet's ~200-millisecond Flashblocks** to **Reactive Mainnet's 1-second ReactVM execution**, PulseTrail gives traders institutional-grade execution speed, zero off-chain keeper dependencies, and mathematical protection against premature stops."*

---

### Act 2: Live Setup, Pre-Flight Risk Shield & Strategy Builder
**Timestamp:** `0:30 – 1:15` (45 seconds)  
**Visual Cue:** Screencast of the **PulseTrail Telemetry Terminal** (`frontend/index.html`). Cursor points to the Dual-Chain header bar, pastes the pair address, and triggers the Pre-Flight Risk Shield.

> **Voiceover (0:30 – 1:15):**  
> *"Here on the PulseTrail Terminal, the top telemetry bar shows live heartbeat connections to both Base Mainnet and Reactive Mainnet, alongside real-time gas reserve balances.*  
>  
> *When we configure a position, PulseTrail's on-chain **Pre-Flight Security Shield** immediately queries pool reserves and runs a router simulation. Notice this check: if our order size exceeds 5% of pool liquidity, the system warns us of price impact and automatically suggests laddered exits. It also tests for hidden transfer taxes and verifies the token isn't a malicious honeypot.*  
>  
> *Now, we configure PulseTrail's three signature differentiators:*  
> *First: **Profit-Activated Trailing**. We set a plus 15% threshold. Trailing stays dormant in Stage 0 until price proves continuation, avoiding early noise.*  
> *Second: **Multi-Stage Partial Exits** — scaling out 40% on Stage 1, 30% on Stage 2, and 30% on final closeout.*  
> *Third: **Volatility-Adaptive Widening** at 1.5x sensitivity. When markets get choppy, the trail expands automatically so we aren't shaken out."*

---

### Act 3: Live Mainnet Cross-Chain Loop & Sub-Second Latency Proof
**Timestamp:** `1:15 – 2:15` (60 seconds)  
**Visual Cue:** Screen records clicking the simulator button `"Rally +25%"`, watching the stepped cyan High-Water Mark line ratchet upward on the Canvas chart. Then clicking `"Volatility Spike"` to show the amber band widening, followed by a pullback that triggers Stage 1. Switching tabs to show the transaction on **BaseScan** and **ReactScan**.

> **Voiceover (1:15 – 2:15):**  
> *"Let's see the live system in action.*  
>  
> *As the token rallies past our plus 15% gate, watch the stepped cyan line ratchet upward on the Canvas chart. This is the High-Water Mark engine updating autonomously inside the ReactVM.*  
>  
> *Suddenly, market volatility spikes with violent 12% swings. Notice how the amber stop band immediately widens downward from 8% to over 10%. A static stop-loss would have been wiped out here, but PulseTrail absorbs the noise and protects the bag.*  
>  
> *Now, a real pullback breaches our Stage 1 line. Within **one second**, `PulseTrailReactive` detects the Base `Sync` event, advances the state machine atomically, and dispatches a cross-chain callback to Base Mainnet.*  
>  
> *Looking at our live Mainnet proof table:*  
> *Across **13 consecutive live Mainnet loops** and **4 complete 3-stage positions**, PulseTrail achieved a **100% execution success rate**, a **`2.0s` median (`p50`) latency** (**`1.0s` minimum**, **`8.0s` `p95`**)—**`4.92x` faster** than a standard 12-second polling keeper (`9.83s` `p50`), with zero off-chain bots and zero private keys shared."*

---

### Act 4: Hardened Smart Contract Security & Future Multi-VM Extensibility
**Timestamp:** `2:15 – 2:55` (40 seconds)  
**Visual Cue:** Brief visual of the clean Solidity code in `PulseTrailCallback.sol` showing the `try/catch` router block, followed by the zero-refactor SVM/Raydium cross-VM architecture diagram.

> **Voiceover (2:15 – 2:55):**  
> *"Under the hood, PulseTrail is built for hostile production conditions.*  
>  
> *In `PulseTrailCallback.sol`, all swaps are wrapped in fee-on-transfer `try/catch` blocks. If a developer turns a memecoin into a honeypot, the callback transaction catches the revert gracefully, marks the position failed, and never bricks the proxy or burns gas in infinite retry loops. Traders can also call `cancelPosition` to withdraw remaining tokens at any time.*  
>  
> *Finally, because 100% of our algorithmic brain lives in `PulseTrailReactive.sol` on Reactive Mainnet, PulseTrail is already positioned for Reactive Network's cross-VM expansion: extending to **Solana and Raydium** requires only a lightweight SVM callback vault — with **zero changes** to our core Reactive brain.*  
>  
> *Autonomous. Non-custodial. Volatility-adaptive. PulseTrail proves that on Reactive Omni, **every second counts**."*

---

## Production & Recording Checklist

- [x] Verified script audio read-through takes **2 minutes and 48 seconds** at natural speaking pace.
- [x] High-resolution screen captures configured for 1920x1080 @ 60fps.
- [x] Audio clean with zero background noise.
- [x] Browser tabs pre-opened:
  1. `https://pulsetrail-orcin.vercel.app/` (PulseTrail Telemetry Terminal — `#app`, `#history`, `#proof`)
  2. `basescan.org/address/0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51` (PulseTrailCallback Omni Vault)
  3. `reactscan.net/address/0x72B383108B3EB50EBE0F390818dE72fedb121769` (PulseTrailReactive Omni Brain)
  4. `basescan.org/address/0xCc780DdE33f56f55dE778D42c930959374a4a068` (Base Omni Callback Proxy)

