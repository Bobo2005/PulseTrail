import {parseAbi} from 'viem';
// Addresses are lower-cased so viem never rejects a bad EIP-55 checksum.
const lc=s=>s.toLowerCase();
export const BASE_ID=8453,REACTIVE_ID=1597;
export const ADDR={
  vault:lc('0x113C8d037d53594ED3Ea8F8e001E14F7b5B6Df51'),          // Base (8453): Reactive Omni PulseTrailCallback (vault + executor)
  callbackProxy:lc('0xCc780DdE33f56f55dE778D42c930959374a4a068'),  // Base (8453): Official Reactive Omni Callback Proxy
  router:lc('0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24'),         // Base (8453): Uniswap V2 router
  demoPool:lc('0x1B2b40430FB0263c7BA25cf4B4FF9462c9153394'),       // Base (8453): PTRAIL / dUSDC demo pool
  brain:lc('0x72B383108B3EB50EBE0F390818dE72fedb121769'),          // Reactive (1597): Reactive Omni PulseTrailReactive
  system:lc('0x8888888888888888888888888888888888888888')          // Reactive (1597): Official Reactive Omni SYSTEM contract
};
export const CALLBACK_ABI=parseAbi([
 "function checkPoolLiquidity(address pair, address tokenIn, uint256 amountIn) external view returns (bool isHealthy, uint256 positionShareBps, uint256 spotPrice1e18, uint256 reserveIn, uint256 reserveOut)",
 "function estimateSellOutput(address tokenIn, address tokenOut, uint256 amountIn, uint16 maxSlippageBps) external view returns (bool canSell, uint256 expectedAmountOut, uint256 minAmountOut)",
 "function createPosition((address tokenIn, address tokenOut, address pair, uint256 amountIn, uint16 activationProfitBps, uint256 hardFloorPrice, uint16[3] baseTrailBps, uint16[3] exitPortionBps, uint16 volatilityMultiplierBps, uint16 maxWideningBps, uint16 maxSlippageBps) params) external returns (uint256 positionId)",
 "function cancelPosition(uint256 positionId) external",
 "function getPosition(uint256 positionId) external view returns ((address owner, address tokenIn, address tokenOut, address pair, bool isToken0, uint256 initialBalance, uint256 remainingBalance, uint256 totalProceeds, uint256 entryPrice, uint256 activationPrice, uint256 hardFloorPrice, uint16[3] baseTrailBps, uint16[3] exitPortionBps, uint16 volatilityMultiplierBps, uint16 maxWideningBps, uint16 maxSlippageBps, uint8 currentStage, uint8 status, uint256 createdAt))",
 "function getUserPositions(address user) external view returns (uint256[] memory)"
]);
export const ERC20_ABI=parseAbi([
  'function approve(address spender,uint256 amount) returns (bool)',
  'function balanceOf(address) view returns (uint256)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',
  'function decimals() view returns (uint8)'
]);
export const FACTORY_ABI=parseAbi([
  'function getPair(address tokenA, address tokenB) external view returns (address pair)'
]);
export const FACTORY_ADDR=lc('0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6');
export const WETH_ADDR=lc('0x4200000000000000000000000000000000000006');
export const USDC_ADDR=lc('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913');
export const QUOTE_TOKENS=[
  {symbol:'WETH',address:lc('0x4200000000000000000000000000000000000006')},
  {symbol:'USDC',address:lc('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913')},
  {symbol:'cbBTC',address:lc('0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf')},
  {symbol:'DAI',address:lc('0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb')},
  {symbol:'VIRTUAL',address:lc('0x0b3e328455c4059EEb9e3f84b5543F74E24e7E1b')},
  {symbol:'DEGEN',address:lc('0x4ed4E862860beD51a9570b96d89aF5E1B0Efefed')}
];
export const PAIR_ABI=parseAbi(['function token0() view returns (address)','function token1() view returns (address)']);
export const TOKENS=[
 // Note: Base MockERC20 (PTRAIL) was deployed at nonce 0 on Base (tx 0xbf56b398...d1e1),
 // sharing the same deterministic CREATE address as PulseTrailReactive (nonce 0 on Reactive).
 {symbol:'PTRAIL',name:'PulseTrail Demo',address:lc('0x43613f719a59D8484ABDF416ecea590D397e1058'),pair:ADDR.demoPool,decimals:18,icon:null},
 {symbol:'USDC',name:'USD Coin',address:lc('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'),pair:lc('0x88A43bbDF9D098eEC7bCEda4e2494615dfD9bB9C'),decimals:6,icon:'https://assets.coingecko.com/coins/images/6319/thumb/usdc.png',noProtect:true},
 {symbol:'WETH',name:'Wrapped Ether',address:lc('0x4200000000000000000000000000000000000006'),pair:lc('0x88A43bbDF9D098eEC7bCEda4e2494615dfD9bB9C'),decimals:18,icon:'https://assets.coingecko.com/coins/images/279/thumb/ethereum.png'},
 {symbol:'BRETT',name:'Brett',address:lc('0x532f27101965dd16442E59d40670FaF5eBB142E4'),pair:lc('0x9866E533A89f3BfC9E66F4c8567A0499C67885b5'),decimals:18,icon:'https://assets.coingecko.com/coins/images/35529/thumb/brett.png'},
 {symbol:'DEGEN',name:'Degen',address:lc('0x4ed4E862860beD51a9570b96d89aF5E1B0Efefed'),pair:lc('0xC9034c3E7F10f545EB41eFa8c71510B7f88A3B29'),decimals:18,icon:'https://assets.coingecko.com/coins/images/34515/thumb/degen.png'},
 {symbol:'TOSHI',name:'Toshi',address:lc('0xAC1Bd2486aAf3B5C0fc3Fd868558b082a531B2B4'),pair:lc('0x51E2a2f8f748184d0E621d960f2A4620b72C41a7'),decimals:18,icon:'https://assets.coingecko.com/coins/images/31126/thumb/Toshi_Logo_200x200.png'}
];
export const PROTECT=TOKENS.filter(t=>!t.noProtect);
export const FEES={protocolBps:0,swapBps:30,gas:'$0.005 to $0.015'};
export const LIMITS={minTrailBps:50,maxTrailBps:5000,maxSlippageBps:2000,liquidityWarnBps:500,slippageBps:300};
export const WIGGLE={multBps:10000,maxBps:1000};
// trails are per step (1, 2, 3), as fractions
export const PRESETS={
 rocket:{name:'Meme coin rocket',blurb:'Starts at +15% with a wide 12% buffer. Lets runners run.',act:.15,trails:[.12,.09,.07]},
 safe:{name:'Conservative lock',blurb:'Starts at +8% with a tight 5% buffer. Locks early gains.',act:.08,trails:[.05,.04,.03]},
 moon:{name:'Risk-free moonbag',blurb:'Starts at +30% with the default 8/6/5% buffers.',act:.30,trails:[.08,.06,.05]}
};
export const TXS=[
 {n:'Deploy Omni Base Vault',net:'Base',block:65055146,act:'Deploy PulseTrailCallback (Omni Proxy 0xCc78...068)',hash:'0x5501bdddbdc0eba221c0cb94713a19c7c28b0449a2d621a7f2e79ec65bcce4c8'},
 {n:'Fund Base Proxy Reserves',net:'Base',block:65055153,act:'depositTo(vault) 0.0005 ETH callback reserve',hash:'0xf5fff3d88776e5d2231f7bf2b471324a9982c3d074a0da5022d285af8f20e9a5'},
 {n:'Deploy Omni Reactive Brain',net:'Reactive',block:11139276,act:'Deploy PulseTrailReactive (Omni SYSTEM 0x8888...8888)',hash:'0x529e1ac5916d9f20c94f288a2f8b5c29e82c4d8f30f52a2d6ee41aeb29cace92'},
 {n:'Fund Reactive Reserves',net:'Reactive',block:11139279,act:'depositTo(brain) 0.5 REACT system reserve',hash:'0xca213dada2d790ad3c60cca24d31443e07bd760571769acccfc57b5289ba08ea'},
 {n:'Authorize Omni Brain',net:'Base',block:65057770,act:'setAuthorizedReactive(0x72B3...1769) on Base Vault',hash:'0x34b3d38edef0142aee23f8d1870db377b3c9c56ae88bd92d58261f08f9d4b109'}
];

export const LOOP_BENCHMARK=[
 {step:'0. Setup & Escrow',net:'Base',chain:'Base Mainnet (8453)',event:'PositionRegistered (posId 2 · entry $1.00 · act $1.15)',block:65057806,timing:'T₀ - 23s',latency:'Baseline',hash:'0x718c01c219e98ab3692b75193945be54e3df76ff2eed82d46f55286b0cb155a6',status:'Confirmed On-Chain'},
 {step:'1. Origin Pullback (T₀)',net:'Base',chain:'Base Mainnet (8453)',event:'Sync ($1.50 HWM → $1.32 dip, -12%)',block:65057919,timing:'T₀ (0.0s)',latency:'Trigger Tick',hash:'0xb418941ae8639c6b3dc9ffbb223d0f6cd22c765605f155ddcfa6af46104fd0f6',status:'Confirmed On-Chain'},
 {step:'2. Reactive Omni Brain (T₁)',net:'Reactive',chain:'Reactive Mainnet (1597)',event:'StageTriggered(stage=1) + requestCallbackV_1_0(1M gas)',block:11139326,timing:'T₀ + 0.0s',latency:'ΔT = 0.00s (same sec)',hash:'0x7a2e9555534886e8ca7bb1f2707582c707804e260d301590aa31fd3706c3ceb5',status:'Confirmed On-Chain'},
 {step:'3. Destination Swap (T₂)',net:'Base',chain:'Base Mainnet (8453)',event:'StageExitExecuted (4,000 PTRAIL → 5,280 dUSDC)',block:65057926,timing:'T₀ + 1.0s',latency:'ΔT = 1.00s (Total: 1.0s)',hash:'0xf4fb73530100146b565dce5c34fbd5f4b69ab4ab46cb90d28064b5af3d04fe32',status:'Confirmed On-Chain'}
];
