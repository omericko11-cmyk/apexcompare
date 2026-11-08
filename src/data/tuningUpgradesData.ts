import { AftermarketUpgrade } from '../types';

export const TUNING_UPGRADES: AftermarketUpgrade[] = [
  // EXHAUST SYSTEMS
  {
    id: 'up-ex-akrapovic-ti',
    name: 'Akrapovič Evolution Titanium Valved Cat-Back Exhaust',
    brand: 'Akrapovič',
    category: 'Performance Exhaust',
    price: 6850,
    hpDelta: 22,
    torqueDelta: 26,
    weightDelta: -28, // sheds 28 lbs!
    description: 'Ultra-lightweight aerospace grade titanium system with carbon tailpipes and active butterfly valves.',
    imageUrl: 'https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 5.0,
    reviewCount: 312
  },
  {
    id: 'up-ex-borla-atak',
    name: 'Borla ATAK High-Flow Stainless Performance Exhaust',
    brand: 'Borla',
    category: 'Performance Exhaust',
    price: 2450,
    hpDelta: 16,
    torqueDelta: 18,
    weightDelta: -14,
    description: 'Acoustically tuned applied kinetics with straight-through core design, maximizing exhaust scavenge.',
    imageUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.8,
    reviewCount: 940
  },
  {
    id: 'up-ex-armytrix-valvetronic',
    name: 'Armytrix Titanium Race Valvetronic Exhaust System',
    brand: 'Armytrix',
    category: 'Performance Exhaust',
    price: 5200,
    hpDelta: 25,
    torqueDelta: 28,
    weightDelta: -32,
    description: 'Smartphone-controlled valved titanium exhaust with ceramic coated quad exhaust tips.',
    imageUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 420
  },

  // CUSTOM WHEELS
  {
    id: 'up-wh-bbs-fir',
    name: 'BBS FI-R Forged Monobloc Lightweight Wheel Set (19/20")',
    brand: 'BBS Germany',
    category: 'Custom Wheels',
    price: 9400,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: -38, // 38 lbs unsprung mass reduction!
    description: 'Aviation-grade forged aluminum wheels with relief holes machined directly in the spokes for maximum unsprung weight reduction.',
    imageUrl: 'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 5.0,
    reviewCount: 280
  },
  {
    id: 'up-wh-volk-te37',
    name: 'Volk Racing TE37 Ultra Track Edition II Forged Wheels',
    brand: 'Rays Engineering',
    category: 'Custom Wheels',
    price: 4600,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: -26,
    description: 'Iconic 6-spoke forged design proven in Super GT racing. Extreme rigidity with anti-tire slip knurling.',
    imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 1240
  },
  {
    id: 'up-wh-apex-vs5rs',
    name: 'APEX VS-5RS Forged Sprint Lightweight Track Wheels',
    brand: 'APEX Wheels',
    category: 'Custom Wheels',
    price: 2950,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: -22,
    description: '10,000-ton forged 6061-T6 aluminum designed specifically to clear massive 6-piston brake calipers.',
    imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.8,
    reviewCount: 860
  },

  // AERO & SPOILERS
  {
    id: 'up-aero-apr-gt250',
    name: 'APR Performance GT-250 Swan Neck Carbon Fiber Rear Wing (67")',
    brand: 'APR Performance',
    category: 'Aero & Spoilers',
    price: 2150,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: 10,
    downforceDeltaLbs: 380, // +380 lbs downforce
    description: 'Swan neck top-mount pylons deliver undisturbed airflow over the airfoil low-pressure underside, creating 380 lbs of rear downforce.',
    imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 450
  },
  {
    id: 'up-aero-voltex-carbon-wing',
    name: 'Voltex Type 7 Carbon Fiber GT Wing with Billet Brackets',
    brand: 'Voltex Racing Japan',
    category: 'Aero & Spoilers',
    price: 3200,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: 12,
    downforceDeltaLbs: 460,
    description: 'Wind-tunnel tested carbon aero wing providing adjustable angle-of-attack for high-speed track stability.',
    imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 5.0,
    reviewCount: 190
  },
  {
    id: 'up-aero-splitter-diffuser',
    name: 'Verus Engineering Front Carbon Splitter & Rear Venturi Diffuser Pack',
    brand: 'Verus Engineering',
    category: 'Aero & Spoilers',
    price: 1850,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: 14,
    downforceDeltaLbs: 290,
    description: 'CFD engineered underbody aero package that balances high-speed front grip and reduces aerodynamic lift.',
    imageUrl: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.8,
    reviewCount: 380
  },

  // TURBO & INDUCTION
  {
    id: 'up-turbo-pure900',
    name: 'Pure Turbos Pure900 Stage 2 Billet Hybrid Turbo Upgrade',
    brand: 'Pure Turbos',
    category: 'Turbo & Induction',
    price: 3495,
    hpDelta: 140, // +140 HP!
    torqueDelta: 130, // +130 lb-ft!
    weightDelta: 4,
    description: 'High-flow billet compressor wheel and enlarged turbine wheel supporting up to 850 WHP on pump or race fuel.',
    imageUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 520
  },
  {
    id: 'up-turbo-ams-alpha12',
    name: 'AMS Alpha 12R Billet Twin-Turbo Competition Kit',
    brand: 'AMS Performance',
    category: 'Turbo & Induction',
    price: 14995,
    hpDelta: 380, // +380 HP!
    torqueDelta: 290,
    weightDelta: 16,
    description: 'World-record winning custom cast stainless manifolds with ceramic ball-bearing billet turbochargers for extreme high-boost output.',
    imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 5.0,
    reviewCount: 165
  },
  {
    id: 'up-turbo-whipple-supercharger',
    name: 'Whipple Gen 5 3.0L Twin-Screw Supercharger Power System',
    brand: 'Whipple',
    category: 'Turbo & Induction',
    price: 8995,
    hpDelta: 285, // +285 HP!
    torqueDelta: 210, // +210 lb-ft!
    weightDelta: 45,
    description: 'Massive positive-displacement twin-screw blower delivering instant torque right off idle with patented dual-core intercooling.',
    imageUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.95,
    reviewCount: 310
  },
  {
    id: 'up-ind-eventuri-carbon',
    name: 'Eventuri Pre-Preg Carbon Fiber Cold Air Intake System',
    brand: 'Eventuri',
    category: 'Turbo & Induction',
    price: 1650,
    hpDelta: 18,
    torqueDelta: 16,
    weightDelta: -6,
    description: 'Inverted cone filter enclosed in an aerodynamically curved carbon housing utilizing the Venturi velocity funnel effect.',
    imageUrl: 'https://images.unsplash.com/photo-1600705722908-bab1e61c0b4d?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 680
  },

  // SUSPENSION & COILOVERS
  {
    id: 'up-susp-kw-v3',
    name: 'KW V3 Clubsport 2-Way Inox-Line Adjustable Coilovers',
    brand: 'KW Automotive',
    category: 'Suspension',
    price: 3899,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: -12,
    description: 'Independently adjustable compression and rebound damping with stainless steel bodies and front uniball camber top mounts.',
    imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 890
  },
  {
    id: 'up-susp-ohlins-dfv',
    name: 'Öhlins Road & Track Dual Flow Valve (DFV) Suspension',
    brand: 'Öhlins Racing',
    category: 'Suspension',
    price: 3450,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: -16,
    description: 'Gold anodized motorsport damping that absorbs sharp track curbs effortlessly while maintaining zero chassis pitch.',
    imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 5.0,
    reviewCount: 640
  },

  // BRAKING
  {
    id: 'up-brk-brembo-gt-bbk',
    name: 'Brembo GT 6-Piston 380mm 2-Piece Floating Big Brake Kit',
    brand: 'Brembo',
    category: 'Braking',
    price: 4350,
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: -18, // lighter rotors & calipers
    description: 'Monobloc calipers paired with floating drilled rotors, delivering fade-free threshold braking under severe track heat.',
    imageUrl: 'https://images.unsplash.com/photo-1600705722908-bab1e61c0b4d?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 780
  },

  // ECU TUNING
  {
    id: 'up-ecu-stage2-custom',
    name: 'Apex Pro Stage 2 ECU Calibration & TCU Transmission Flash',
    brand: 'Apex Tuning Works',
    category: 'ECU Tune',
    price: 1450,
    hpDelta: 65, // +65 HP!
    torqueDelta: 75, // +75 lb-ft!
    weightDelta: 0,
    description: 'Dyno-optimized ignition timing, raised boost curves, smoothed throttle mapping, and lightning-fast dual-clutch shift times.',
    imageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=600&q=80',
    compatibleCarIds: ['all'],
    qualityRating: 4.9,
    reviewCount: 1540
  }
];

export const BUILD_PRESET_PACKAGES = [
  {
    title: 'Street Performance Spec (Stage 1)',
    description: 'High-flow cold air intake, titanium cat-back exhaust, and ECU recalibration for spirited daily driving.',
    upgradeIds: ['up-ex-akrapovic-ti', 'up-ind-eventuri-carbon', 'up-ecu-stage2-custom']
  },
  {
    title: 'Track Attack Clubsport (Lightweight & Aero)',
    description: 'Ultra-light forged BBS wheels, APR swan-neck carbon wing, KW V3 coilovers, and Brembo GT big brakes.',
    upgradeIds: ['up-wh-bbs-fir', 'up-aero-apr-gt250', 'up-susp-kw-v3', 'up-brk-brembo-gt-bbk']
  },
  {
    title: 'Apex Time-Attack Monster (Full Stage 2)',
    description: 'Every high-octane modification installed: Pure Turbo/Whipple, full aero, titanium exhaust, forged wheels, and ECU tune.',
    upgradeIds: ['up-turbo-pure900', 'up-ex-akrapovic-ti', 'up-wh-bbs-fir', 'up-aero-apr-gt250', 'up-susp-ohlins-dfv', 'up-brk-brembo-gt-bbk', 'up-ecu-stage2-custom']
  }
];
