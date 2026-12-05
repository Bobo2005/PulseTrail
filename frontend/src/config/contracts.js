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

export const BENCHMARK_STATS={"totalLoops":13,"completedPositions":4,"successRatePct":100,"total":{"count":13,"min":1,"p50":2,"mean":2.769,"p95":8,"max":14},"react":{"count":13,"min":0,"p50":0,"mean":0,"p95":0,"max":0},"callback":{"count":13,"min":1,"p50":2,"mean":3,"p95":8,"max":14},"baseBlocks":{"count":13,"min":5,"p50":8,"mean":14,"p95":40.6,"max":73}};
export const KEEPER_COMPARISON=[{"arch":"PulseTrail (Reactive Omni)","p50":"2.00s","p95":"8.00s","range":"1.00s – 14.00s","speedup":"Baseline Winner","infra":"None (100% On-Chain)","highlight":true},{"arch":"Fast Polling Keeper (5s)","p50":"5.735s","p95":"6.729s","range":"3.66s – 6.81s","speedup":"2.87x slower","infra":"Server + RPC + Hot Key","highlight":false},{"arch":"Standard Polling Keeper (12s)","p50":"9.83s","p95":"12.941s","range":"4.92s – 13.18s","speedup":"4.92x slower","infra":"Server + RPC + Hot Key","highlight":false}];
export const MULTI_LOOP_RUNS=[{"i":1,"pos":2,"stage":1,"portion":"40%","t0Hash":"0xb418941ae8639c6b3dc9ffbb223d0f6cd22c765605f155ddcfa6af46104fd0f6","t0Blk":65057919,"t1Hash":"0x7a2e9555534886e8ca7bb1f2707582c707804e260d301590aa31fd3706c3ceb5","t1Blk":11139326,"t2Hash":"0xf4fb73530100146b565dce5c34fbd5f4b69ab4ab46cb90d28064b5af3d04fe32","t2Blk":65057926,"totalSec":1,"blks":7,"proceeds":"5280.0"},{"i":2,"pos":4,"stage":1,"portion":"40%","t0Hash":"0x678fac9a27cd9af9a5a482fc13edf7957e4fae76c8d23c4890da05d44309fafd","t0Blk":66504327,"t1Hash":"0x8dbb793ff2446b5c3a97748e69f836e1392841458b262eee009876e506616cf0","t1Blk":11504214,"t2Hash":"0xffbd29a27c785cb5132093646ec114f1093ce71d173e80274ef2c703db3b019d","t2Blk":66504333,"totalSec":1,"blks":6,"proceeds":"2640.0"},{"i":3,"pos":4,"stage":2,"portion":"30%","t0Hash":"0x4d9a0c2e9b875f5ad63861c9c08eda3e45185276221bb6228e509fc7fad10b06","t0Blk":66504400,"t1Hash":"0xc750cd706ea00c895a0e1083612c7cd0a1dd377207c63d216c9f4f6ef544107e","t1Blk":11504232,"t2Hash":"0xa9ca43fe326cba145b46245b3f4bf70694897bf4b18f23b5c50a4d22bd6138ba","t2Blk":66504405,"totalSec":1,"blks":5,"proceeds":"1770.0"},{"i":4,"pos":4,"stage":3,"portion":"30%","t0Hash":"0x7a03b36161576b34840f25cb6b9a7999a89176b2792217298e0aaa4949be9b47","t0Blk":66504475,"t1Hash":"0xc9999cee0b64e1ab0d6828327e25388ffbc56996ea5fe8cfd0006229e7b046c5","t1Blk":11504251,"t2Hash":"0xf32f842b4059b543e576de1550405ced7ba6628f129d2067fd8c3ad5f909ad73","t2Blk":66504483,"totalSec":2,"blks":8,"proceeds":"1590.0"},{"i":5,"pos":5,"stage":1,"portion":"40%","t0Hash":"0xa853f6ca4d35b46ccf40582d7600a51dc15dcc71c10b303e11bb032384f53c18","t0Blk":66504808,"t1Hash":"0x02d6945565dd905b6fe633a305af3eb15585b7cc7bcf3ef747523affb48cb5fb","t1Blk":11504334,"t2Hash":"0x2bc31db03fe05c85cdf8a4262dad42f96b094b18d1c2cc7818c8b8ce30e0135d","t2Blk":66504820,"totalSec":2,"blks":12,"proceeds":"2640.0"},{"i":6,"pos":5,"stage":2,"portion":"30%","t0Hash":"0xb3a43fe411248c6a7a3c935330dbdb355290b4f97cf466b9685e9a9b1e97aa6a","t0Blk":66504994,"t1Hash":"0x5e4a5441bcee1a421fca1e1bcba17f0d760c9d3683a3d2a732369ac5401fd0f3","t1Blk":11504380,"t2Hash":"0x3ac168dcd13a0a9e214de263a4a4b4c3dfa6dc562703d738c7b69d5b93f45938","t2Blk":66505013,"totalSec":4,"blks":19,"proceeds":"1770.0"},{"i":7,"pos":5,"stage":3,"portion":"30%","t0Hash":"0x0d77592c5e51388fa056c72e7c8432a7e0385bb7d6f52ef663d037b0cf2be60b","t0Blk":66505158,"t1Hash":"0xf96ac5b6a6a9a5e99f04fa95d2cc06b458420b679ca66aedc35aecfbe57ab26e","t1Blk":11504420,"t2Hash":"0x87b73f671a53782b3e2cdf68e56dd610c44a21781bf6fc9084278df6c6e0a80a","t2Blk":66505231,"totalSec":14,"blks":73,"proceeds":"1590.0"},{"i":8,"pos":6,"stage":1,"portion":"40%","t0Hash":"0xb3f52b691a86d269ccdff8cc21b9dce20d10cd81a400d00749f86428511c5a10","t0Blk":66509572,"t1Hash":"0x04c56464e9a81db7100a240effa983488b4d55238f55d2e9f13eabbae06db506","t1Blk":11505531,"t2Hash":"0x130779cb8b68e499d1d495ac7ef069fda4421fa54820b8345852fa0ed2b21728","t2Blk":66509581,"totalSec":1,"blks":9,"proceeds":"2640.0"},{"i":9,"pos":6,"stage":2,"portion":"30%","t0Hash":"0xeaaf6106657c0b0df1536a4ae42aa259531597e74838005aafb317d2c9dca6ae","t0Blk":66511095,"t1Hash":"0xe112c825698ef6781232842329e1c38c41bb1755dcfc7bc08ca6149f98c31da9","t1Blk":11505914,"t2Hash":"0x85041a0ea3b88f4c7eecac96079496aa25ecf8cf19d0d3889d29fee765f9a1af","t2Blk":66511102,"totalSec":2,"blks":7,"proceeds":"1770.0"},{"i":10,"pos":6,"stage":3,"portion":"30%","t0Hash":"0x0db9722c0c433ea8cd3875c1e3b9875d4ecce75fca948cb0f279f2559411dc96","t0Blk":66511165,"t1Hash":"0x5f0edcfd5f91ceed459dd90327f5cc3c1228bc364056a7a20670579daaa15834","t1Blk":11505932,"t2Hash":"0x6475db53ffba3a6a64faccbdb2dc5b4e6b14e49162a668279fa78d4556adf8dc","t2Blk":66511180,"totalSec":3,"blks":15,"proceeds":"1590.0"},{"i":11,"pos":7,"stage":1,"portion":"40%","t0Hash":"0x76017bdbe5bea0bba24806b2ab3f0441f9da53135d2abb39f96a5fab4f8b27da","t0Blk":66511473,"t1Hash":"0xbd845e16f4a855c7c78525d624c28e1cc3f6dccb0502f01b36f84abd9d62d147","t1Blk":11506009,"t2Hash":"0x5e4d6d861e85a7531c1f8eb7526cb831d2a1d87a780c6f83b7768c5b2e51ba41","t2Blk":66511482,"totalSec":2,"blks":9,"proceeds":"2640.0"},{"i":12,"pos":7,"stage":2,"portion":"30%","t0Hash":"0x747f9cc8dfcfbd05515754fe3bf31111486f9202683a7068ad17b1a2af9e1f60","t0Blk":66511589,"t1Hash":"0x6c8a1194d157e6328593077bd3fec34e0701b8b2c93598499f793d30f4f690c2","t1Blk":11506038,"t2Hash":"0xad8d0990d20e80d2fdae3283795a5a2362f1c4c4a9fbb657dbd7ae74b93858b6","t2Blk":66511595,"totalSec":1,"blks":6,"proceeds":"1770.0"},{"i":13,"pos":7,"stage":3,"portion":"30%","t0Hash":"0x6f5d8647da87427f8af89efca4645df4869e7e4e050449575eaeec544de362df","t0Blk":66511656,"t1Hash":"0x665ceb96dc504555677b97f39978c64d1084869e271bf329963a900d64a96eed","t1Blk":11506055,"t2Hash":"0x903e47cbd975e0d142deee0bb6a783cca2b7dc10a66187547e238309a5a43792","t2Blk":66511662,"totalSec":2,"blks":6,"proceeds":"1590.0"}];
