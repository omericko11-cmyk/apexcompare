import { CarPart } from '../types';

export const INITIAL_PARTS: CarPart[] = [
  // BRAKES & ROTORS
  {
    id: 'brembo-gt-bbk',
    name: 'Brembo GT 6-Piston Big Brake Kit (380mm)',
    category: 'Brakes & Rotors',
    brand: 'Brembo Racing',
    partNumber: 'BRM-1N1-9004A',
    price: 4350,
    imageUrl: 'https://images.unsplash.com/photo-1600705722908-bab1e61c0b4d?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 842,
    verifiedBuyerScore: 98,
    durabilityScore: 9.8,
    buildMaterial: 'Monobloc Cast Aluminum & Type III Hard Anodized',
    warranty: '5 Years / Unlimited Mileage',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '-22% Braking Distance & Zero Fade in 25-Lap Sessions',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 97,
    compatibleVehicles: ['Porsche 911 GT3', 'BMW M4', 'Toyota GR Supra', 'Corvette C8', 'Civic Type R'],
    description: 'The pinnacle of motorsport braking technology. Features 6-piston staggered aluminum calipers and 2-piece floating drilled discs.',
    reviews: [
      {
        id: 'r1',
        author: 'Marcus Vance (SCCA Racer)',
        verifiedBuyer: true,
        rating: 5,
        date: '2 months ago',
        comment: 'Lap after lap at Laguna Seca with zero brake fade. Pedal feel is rock solid and confidence-inspiring.',
        pros: 'Immediate bite, zero thermal fade, beautiful red finish',
        cons: 'Pricier than competitors, generates moderate brake dust'
      },
      {
        id: 'r2',
        author: 'Julian Thorne',
        verifiedBuyer: true,
        rating: 5,
        date: '4 months ago',
        comment: 'Replaced my factory setup on my M4. Night and day difference. Stops like hitting a brick wall in a good way.',
        pros: 'Phenomenal stopping power, stellar build quality',
        cons: 'Requires 19-inch wheels or larger for clearance'
      }
    ]
  },
  {
    id: 'stoptech-trophy-sport',
    name: 'StopTech STR Trophy Sport Big Brake Kit',
    category: 'Brakes & Rotors',
    brand: 'StopTech',
    partNumber: 'ST-83.130.6800',
    price: 3690,
    imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.7,
    reviewCount: 615,
    verifiedBuyerScore: 94,
    durabilityScore: 9.2,
    buildMaterial: 'Forged 6061-T6 Aluminum Alloy w/ Natural Anodize',
    warranty: '3 Years Limited',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '-18% Stopping Distance & Improved Pedal Modulation',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 91,
    compatibleVehicles: ['BMW M4', 'Ford Mustang Dark Horse', 'Toyota GR Supra', 'Civic Type R'],
    description: 'Forged lightweight calipers offering 20% weight reduction over standard cast units with patented AeroRotors for superior cooling.',
    reviews: [
      {
        id: 'r3',
        author: 'Dave Miller',
        verifiedBuyer: true,
        rating: 5,
        date: '1 month ago',
        comment: 'Lightweight forged bodies shed noticeable unsprung mass. Rotor vanes pump air like a turbine.',
        pros: 'Lighter than Brembo GT, easier pad changes',
        cons: 'Anodized finish stains if harsh wheel cleaner is used'
      }
    ]
  },
  {
    id: 'powerstop-track-day-spec',
    name: 'PowerStop Track Day Extreme Caliper & Rotor Kit',
    category: 'Brakes & Rotors',
    brand: 'PowerStop',
    partNumber: 'PWS-TDK-449',
    price: 1850,
    imageUrl: 'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.4,
    reviewCount: 1120,
    verifiedBuyerScore: 89,
    durabilityScore: 8.3,
    buildMaterial: 'High-Carbon G3000 Iron & Powdercoated Ductile Calipers',
    warranty: '2 Years / 24,000 Miles',
    easeOfInstallation: 'DIY Intermediate',
    performanceGain: '-12% Braking Distance, Elevated Friction Mu @ 1200°F',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 82,
    compatibleVehicles: ['Ford Mustang Dark Horse', 'Honda Civic Type R', 'Toyota GR Supra'],
    description: 'High-value track-ready compound with high-carbon slotted rotors engineered for weekend HPDE enthusiasts on a budget.',
    reviews: [
      {
        id: 'r4',
        author: 'Alex Ramirez',
        verifiedBuyer: true,
        rating: 4,
        date: '3 months ago',
        comment: 'Best bang for buck brake kit on the market. Handled 4 full track days without grooving or shudder.',
        pros: 'Affordable price, great thermal ceiling',
        cons: 'Squeals lightly at cold morning stoplights'
      }
    ]
  },

  // SUSPENSION & COILOVERS
  {
    id: 'kw-v3-clubsport',
    name: 'KW V3 Clubsport 2-Way Adjustable Coilovers',
    category: 'Suspension & Coilovers',
    brand: 'KW Suspensions',
    partNumber: 'KW-352200AU',
    price: 3899,
    imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 934,
    verifiedBuyerScore: 97,
    durabilityScore: 9.7,
    buildMaterial: 'Inox-Line Stainless Steel & Composite Spring Seats',
    warranty: 'Lifetime Limited',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '+0.15G Lateral Grip & Individually Tuned Bump/Rebound',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 96,
    compatibleVehicles: ['Porsche 911 GT3', 'BMW M4', 'Toyota GR Supra', 'Civic Type R', 'Corvette C8'],
    description: 'German engineeredinox-line stainless technology. 16 clicks of rebound adjustment and 12 clicks of low-speed compression adjustment.',
    reviews: [
      {
        id: 'r5',
        author: 'Christian Bauer',
        verifiedBuyer: true,
        rating: 5,
        date: '3 weeks ago',
        comment: 'Transformed my car into a precision scalpel. The stainless steel threads will never seize in winter road salt.',
        pros: 'Unmatched damping control, indestructible stainless bodies',
        cons: 'Requires knowledgeable tuning to dial in properly'
      }
    ]
  },
  {
    id: 'ohlins-road-track',
    name: 'Öhlins Road & Track Dual Flow Valve Coilovers',
    category: 'Suspension & Coilovers',
    brand: 'Öhlins Racing',
    partNumber: 'OHL-POZ-MN02',
    price: 3450,
    imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.95,
    reviewCount: 780,
    verifiedBuyerScore: 99,
    durabilityScore: 9.6,
    buildMaterial: 'Lightweight Aircraft Aluminum & Micro-Finished Chrome',
    warranty: '2 Years Manufacturer',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: 'Dual Flow Valve (DFV) Comfort over Curbs + Track Stiffness',
    noiseVibrationHarshness: 'OEM Quiet',
    qualityScore: 98,
    compatibleVehicles: ['Porsche 911 GT3', 'BMW M4', 'Toyota GR Supra', 'Civic Type R'],
    description: 'Gold standard DFV technology absorbs sharp curbing without upsetting tire contact patch while keeping roll flat through sweepers.',
    reviews: [
      {
        id: 'r6',
        author: 'Ethan Brooks',
        verifiedBuyer: true,
        rating: 5,
        date: '5 months ago',
        comment: 'How it handles track curbs while feeling more compliant than factory on city streets is pure Swedish magic.',
        pros: 'Incredible DFV valving, gold aesthetic, featherweight',
        cons: 'Recommended rebuild interval at 30k miles for track use'
      }
    ]
  },
  {
    id: 'bc-racing-br-series',
    name: 'BC Racing BR Series Custom Coilovers',
    category: 'Suspension & Coilovers',
    brand: 'BC Racing',
    partNumber: 'BC-I-14-BR',
    price: 1295,
    imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.5,
    reviewCount: 2450,
    verifiedBuyerScore: 90,
    durabilityScore: 8.5,
    buildMaterial: 'T6061 Aluminum Rings & High-Strength Steel Tubes',
    warranty: '1 Year Warranty',
    easeOfInstallation: 'DIY Intermediate',
    performanceGain: '30-Level Damping Adjustment & Full Height Customization',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 84,
    compatibleVehicles: ['Toyota GR Supra', 'Ford Mustang Dark Horse', 'Honda Civic Type R', 'BMW M4'],
    description: 'The most popular enthusiast coilover worldwide. Pillowball upper mounts with camber plates included on front struts.',
    reviews: [
      {
        id: 'r7',
        author: 'Kyle Jenkins',
        verifiedBuyer: true,
        rating: 4.5,
        date: '2 months ago',
        comment: 'For $1,300 with camber plates included, you cannot beat this value for daily street and occasional weekend tracks.',
        pros: 'Exceptional price, includes front camber plates, wide adjustment',
        cons: 'Ride can get bouncy if set to extreme stiffness'
      }
    ]
  },

  // EXHAUST SYSTEMS
  {
    id: 'akrapovic-evolution-titanium',
    name: 'Akrapovič Evolution Line Titanium Exhaust',
    category: 'Exhaust Systems',
    brand: 'Akrapovič',
    partNumber: 'AKR-S-PO992-EVO',
    price: 8950,
    imageUrl: 'https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=800&q=80',
    overallRating: 5.0,
    reviewCount: 310,
    verifiedBuyerScore: 100,
    durabilityScore: 10.0,
    buildMaterial: 'Proprietary Ultra-Lightweight Titanium Alloy & Carbon Tips',
    warranty: '4 Years Unlimited Mileage',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '+21.5 HP, +28 Nm Torque, Sheds 24.2 lbs off Rear Axle',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 99,
    compatibleVehicles: ['Porsche 911 GT3', 'BMW M4', 'Audi RS6 Avant', 'Corvette C8'],
    description: 'Formed from bespoke aerospace titanium. Integrated dual exhaust valves provide a throatier idle and an intoxicating acoustic howl at redline.',
    reviews: [
      {
        id: 'r8',
        author: 'Dominic Sterling',
        verifiedBuyer: true,
        rating: 5,
        date: '1 month ago',
        comment: 'The acoustic symphony is pure Formula 1. The robotic TIG welds look like modern jewelry.',
        pros: 'Flawless titanium artistry, huge weight reduction, zero drone',
        cons: 'Extremely high investment cost'
      }
    ]
  },
  {
    id: 'borla-atak-catback',
    name: 'Borla ATAK Active Exhaust System with Dual Tips',
    category: 'Exhaust Systems',
    brand: 'Borla Performance',
    partNumber: 'BOR-140837BC',
    price: 2499,
    imageUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.8,
    reviewCount: 1420,
    verifiedBuyerScore: 96,
    durabilityScore: 9.5,
    buildMaterial: 'T-304 Aircraft Grade Stainless Steel',
    warranty: 'Million-Mile Warranty',
    easeOfInstallation: 'DIY Intermediate',
    performanceGain: '+14 HP, +16 lb-ft, Patented Acoustically Tuned Core',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 92,
    compatibleVehicles: ['Ford Mustang Dark Horse', 'Corvette Z06', 'Toyota GR Supra'],
    description: 'Acoustically-Tuned Applied Kinetics produces highest possible decibel output while eliminating interior cabin resonance and highway drone.',
    reviews: [
      {
        id: 'r9',
        author: 'Brandon Cole',
        verifiedBuyer: true,
        rating: 5,
        date: '2 months ago',
        comment: 'Million-mile warranty says it all. The V8 bark when opening the throttle makes hairs stand on your neck.',
        pros: 'Million-mile warranty, aggressive roar, no drone on cruise',
        cons: 'Tips require frequent wiping to stay spotless'
      }
    ]
  },

  // TURBOS & SUPERCHARGERS
  {
    id: 'garrett-g30-770-turbo',
    name: 'Garrett G-Series G30-770 Dual Ball Bearing Turbo',
    category: 'Turbos & Superchargers',
    brand: 'Garrett Motion',
    partNumber: 'GAR-880693-5002S',
    price: 2650,
    imageUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 420,
    verifiedBuyerScore: 97,
    durabilityScore: 9.6,
    buildMaterial: 'CFD Billet Compressor Wheel & Mar-M Superalloy Turbine',
    warranty: '2 Years Manufacturer',
    easeOfInstallation: 'Professional Recommended',
    performanceGain: 'Supports 475 to 770 HP with 30% Faster Spool Time',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 95,
    compatibleVehicles: ['Toyota GR Supra', 'Honda Civic Type R', 'BMW M4'],
    description: 'State-of-the-art aerodynamics with Mar-M turbine wheel rated up to 1050°C exhaust gas temperatures and ceramic dual ball bearings.',
    reviews: [
      {
        id: 'r10',
        author: 'Kenji Takahashi',
        verifiedBuyer: true,
        rating: 5,
        date: '3 months ago',
        comment: 'Spools almost 600 RPM earlier than my previous generation turbo while holding 32 PSI all the way to fuel cutoff.',
        pros: 'Incredible transient response, handles extreme thermal stress',
        cons: 'Requires custom manifold fabrication or adapter kits'
      }
    ]
  },
  {
    id: 'whipple-gen5-supercharger',
    name: 'Whipple Gen 5 3.0L Twin-Screw Supercharger Kit',
    category: 'Turbos & Superchargers',
    brand: 'Whipple Superchargers',
    partNumber: 'WHP-WK-2630-30',
    price: 8495,
    imageUrl: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 380,
    verifiedBuyerScore: 98,
    durabilityScore: 9.7,
    buildMaterial: 'High-Precision Extruded Aluminum Rotors & Billet Front Drive',
    warranty: '3 Years / 36,000 Miles Powertrain Option',
    easeOfInstallation: 'Professional Recommended',
    performanceGain: '+310 HP & +240 lb-ft on 93 Octane Pump Gas',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 96,
    compatibleVehicles: ['Ford Mustang Dark Horse', 'Corvette C8'],
    description: 'Inverted design with massive dual-pass intercooler cores, delivering instantaneous instant-boost torque off the line without heat-soak.',
    reviews: [
      {
        id: 'r11',
        author: 'Derek Campbell',
        verifiedBuyer: true,
        rating: 5,
        date: '4 months ago',
        comment: 'Turned the Dark Horse into an 800+ HP supercar destroyer. The supercharger whine is intoxicating.',
        pros: 'Massive immediate torque, OEM-like fitment, great cooling',
        cons: 'Heavy packaging requires minor cowl trimming'
      }
    ]
  },

  // PERFORMANCE TIRES
  {
    id: 'michelin-cup-2-r',
    name: 'Michelin Pilot Sport Cup 2 R Track Tires (Set of 4)',
    category: 'Performance Tires',
    brand: 'Michelin',
    partNumber: 'MICH-PSC2R-SET',
    price: 2450,
    imageUrl: 'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.95,
    reviewCount: 1850,
    verifiedBuyerScore: 99,
    durabilityScore: 7.2,
    buildMaterial: 'Motorsport Homologated Sticky Bi-Compound & Aramid Belt',
    warranty: 'Track Wear (No Mileage Warranty)',
    easeOfInstallation: 'DIY Beginner',
    performanceGain: '+0.5s per km Lap Time Advantage & 1.45G Lateral Grip',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 94,
    compatibleVehicles: ['Porsche 911 GT3', 'Corvette Z06', 'Ferrari 296 GTB', 'McLaren 750S', 'BMW M4'],
    description: 'The exact tire used to set Nürburgring production car records. Delivers racing slick levels of dry mechanical grip.',
    reviews: [
      {
        id: 'r12',
        author: 'Sebastian Koch',
        verifiedBuyer: true,
        rating: 5,
        date: '2 weeks ago',
        comment: 'Pure cheat code for time attack. Dropped 2.4 seconds on my personal best at Road Atlanta on the first outing.',
        pros: 'Incomparable dry grip, razor sharp steering feedback',
        cons: 'Wears rapidly (10-15 heat cycles), hydroplanes easily in rain'
      }
    ]
  },
  {
    id: 'continental-extremecontact-force',
    name: 'Continental ExtremeContact Force 200TW Endurance',
    category: 'Performance Tires',
    brand: 'Continental',
    partNumber: 'CON-ECF-200TW',
    price: 1480,
    imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.7,
    reviewCount: 920,
    verifiedBuyerScore: 95,
    durabilityScore: 9.3,
    buildMaterial: 'SportPlus Technology with High Silica Compound',
    warranty: '30,000 Miles Road & Track',
    easeOfInstallation: 'DIY Beginner',
    performanceGain: 'High Consistency across 8-Hour Endurance Stints & Wet Grip',
    noiseVibrationHarshness: 'OEM Quiet',
    qualityScore: 91,
    compatibleVehicles: ['Toyota GR Supra', 'BMW M4', 'Honda Civic Type R', 'Ford Mustang Dark Horse'],
    description: 'Developed in partnership with Hoosier for 200 treadwear endurance competition. Consistent grip with 3x the lifespan of Cup 2 R.',
    reviews: [
      {
        id: 'r13',
        author: 'Tyler Vance',
        verifiedBuyer: true,
        rating: 5,
        date: '1 month ago',
        comment: 'Lasts an entire season of track days without delaminating or falling off a cliff. Super predictable at the limit.',
        pros: 'Exceptional longevity, great in the wet, very consistent',
        cons: 'Slightly less outright 1-lap peak grip than Cup 2 R'
      }
    ]
  },

  // COLD AIR INTAKES
  {
    id: 'eventuri-carbon-intake',
    name: 'Eventuri Carbon Fiber Pre-Preg Cold Air Intake System',
    category: 'Cold Air Intake',
    brand: 'Eventuri',
    partNumber: 'EVE-B58-CF-INT',
    price: 1595,
    imageUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 540,
    verifiedBuyerScore: 97,
    durabilityScore: 9.8,
    buildMaterial: '100% Pre-Preg Autoclave 2x2 Twill Carbon Fiber',
    warranty: 'Lifetime Workmanship Warranty',
    easeOfInstallation: 'DIY Intermediate',
    performanceGain: '+18 HP, +15 lb-ft, Aerodynamic Venturi Velocity Funnel',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 96,
    compatibleVehicles: ['Toyota GR Supra', 'BMW M4', 'Audi RS6 Avant', 'Civic Type R'],
    description: 'Patented reverse-mounted cone filter inside a genuine carbon fiber aerodynamic housing that funnels laminar air smoothly into the turbo compressor.',
    reviews: [
      {
        id: 'r14',
        author: 'Harrison Lee',
        verifiedBuyer: true,
        rating: 5,
        date: '2 months ago',
        comment: 'The carbon weave matches OEM perfectly. The turbo spool and blow-off whistle sounds glorious with windows down.',
        pros: 'Verified dyno gains, true cold air ducting, stunning engine bay jewel',
        cons: 'Premium cost compared to plastic alternatives'
      }
    ]
  },

  // ECU TUNING & ELECTRONICS
  {
    id: 'cobb-accessport-v3',
    name: 'COBB Accessport V3 In-Cabin Flash Tuner & Monitor',
    category: 'ECU Tuning & Electronics',
    brand: 'COBB Tuning',
    partNumber: 'COB-AP3-FOR-004',
    price: 725,
    imageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.8,
    reviewCount: 3820,
    verifiedBuyerScore: 96,
    durabilityScore: 9.4,
    buildMaterial: 'High-Res Full-Color Display with Billet Magnetic Mount',
    warranty: '1 Year Hardware / Free Lifetime Firmware Maps',
    easeOfInstallation: 'DIY Beginner',
    performanceGain: '+35 to +70 HP in 15 Minutes Plug & Play Flash via OBD2',
    noiseVibrationHarshness: 'OEM Quiet',
    qualityScore: 93,
    compatibleVehicles: ['Ford Mustang Dark Horse', 'Honda Civic Type R', 'Toyota GR Supra'],
    description: 'World-renowned handheld tuning programmer. Live digital gauge display with high-speed data-logging, diagnostic code scanning, and anti-theft mode.',
    reviews: [
      {
        id: 'r15',
        author: 'Zachary Palmer',
        verifiedBuyer: true,
        rating: 5,
        date: '3 weeks ago',
        comment: 'Flashed Stage 1 in my driveway in 12 minutes. Throttle lag vanished and the midrange torque punch is addictive.',
        pros: 'Extremely easy plug-and-play, live gauges, easy return to stock',
        cons: 'Locked to single VIN unless uninstalled'
      }
    ]
  },

  // WHEELS & AERO
  {
    id: 'bbs-fir-forged-wheels',
    name: 'BBS FI-R Forged Monobloc Centerlock / 5-Lug Wheels (Set of 4)',
    category: 'Wheels & Aero',
    brand: 'BBS Motorsport',
    partNumber: 'BBS-FIR-2095',
    price: 9800,
    imageUrl: 'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 310,
    verifiedBuyerScore: 99,
    durabilityScore: 9.9,
    buildMaterial: 'Aircraft-Grade Forged 6000-Series Aluminum with Relief Cutouts',
    warranty: 'Lifetime Structural / 2 Years Finish',
    easeOfInstallation: 'DIY Beginner',
    performanceGain: '-34 lbs Unsprung Mass & Instant Steering Turn-In Crispness',
    noiseVibrationHarshness: 'OEM Quiet',
    qualityScore: 98,
    compatibleVehicles: ['Porsche 911 GT3 RS', 'BMW M4 Competition', 'Corvette Z06 C8', 'Nissan GT-R NISMO'],
    description: 'The pinnacle of lightweight wheel engineering. BBS signature hollow spokes with weight-relief windows machined directly through the spokes.',
    reviews: [
      {
        id: 'r16',
        author: 'Dmitri V.',
        verifiedBuyer: true,
        rating: 5,
        date: '1 month ago',
        comment: 'Car feels 300 lbs lighter on turn-in. The steering precision and suspension response over kerbs is incredible.',
        pros: 'Astronomically light (17.4 lbs per wheel), breathtaking CNC craftsmanship',
        cons: 'High investment price point'
      }
    ]
  },
  {
    id: 'apr-gt250-carbon-wing',
    name: 'APR Performance GT-250 67-Inch Swan Neck Carbon Fiber Wing',
    category: 'Wheels & Aero',
    brand: 'APR Performance',
    partNumber: 'APR-AS-106752',
    price: 2450,
    imageUrl: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.8,
    reviewCount: 520,
    verifiedBuyerScore: 95,
    durabilityScore: 9.5,
    buildMaterial: 'Autoclave Pre-Preg 2x2 Carbon Fiber with 6061-T6 Billet Uprights',
    warranty: '1 Year Limited Manufacturer',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '+480 lbs Functional High-Speed Downforce with Minimal Drag Penalty',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 94,
    compatibleVehicles: ['Porsche 911 GT3 RS', 'Corvette Z06 C8', 'Toyota GR Supra', 'Ford Mustang Dark Horse', 'BMW M4'],
    description: 'Wind-tunnel tested swan neck top-mount aerodynamic airfoil. Provides uninhibited airflow across the low-pressure underside of the wing blade.',
    reviews: [
      {
        id: 'r17',
        author: 'Cole Henderson',
        verifiedBuyer: true,
        rating: 5,
        date: '2 months ago',
        comment: 'Completely planted the rear end of my Supra through the high-speed sweepers at Road Atlanta. Gained 1.8 seconds per lap.',
        pros: 'True functional downforce, superb carbon weave consistency, adjustable angle of attack',
        cons: 'Requires precise decklid reinforcement drilling'
      }
    ]
  },

  // COOLING & INTERCOOLERS
  {
    id: 'csf-triple-core-intercooler',
    name: 'CSF Dual-Pass Triple-Core High-Performance Heat Exchanger & Intercooler',
    category: 'Cooling & Intercoolers',
    brand: 'CSF Race Cooling',
    partNumber: 'CSF-8115-R',
    price: 1895,
    imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 418,
    verifiedBuyerScore: 97,
    durabilityScore: 9.7,
    buildMaterial: '100% TIG-Welded Aircraft Military Grade B-Tube Aluminum',
    warranty: '2 Years Manufacturer Warranty',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '-38°F Intake Air Temp (IAT) Drop & Complete Elimination of Heat Soak',
    noiseVibrationHarshness: 'OEM Quiet',
    qualityScore: 96,
    compatibleVehicles: ['Toyota GR Supra', 'BMW M4 Competition', 'Nissan GT-R NISMO', 'Audi RS6 Avant'],
    description: 'Proprietary B-Tube technology delivers 15% more heat dissipation surface area than standard oval tubes. Keeps turbo charge air ice cold through back-to-back hot laps.',
    reviews: [
      {
        id: 'r18',
        author: 'Ryan Gallagher',
        verifiedBuyer: true,
        rating: 5,
        date: '3 weeks ago',
        comment: 'Dyno tested in 95 degree summer heat. Did 6 dyno pulls in a row with zero timing pull or horsepower degradation.',
        pros: 'Huge drop in charge air temperatures, drop-in fitment, gorgeous end tanks',
        cons: 'Tighter front bumper clearance during install'
      }
    ]
  },

  // TURBOS & SUPERCHARGERS
  {
    id: 'pure900-hybrid-turbo',
    name: 'Pure Turbos Pure900 Billet Wheel High-Flow Hybrid Turbo Kit',
    category: 'Turbos & Superchargers',
    brand: 'Pure Turbos USA',
    partNumber: 'PUR-B58-900',
    price: 3495,
    imageUrl: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 672,
    verifiedBuyerScore: 98,
    durabilityScore: 9.6,
    buildMaterial: 'CNC Point-Milled Billet Compressor & Inconel Turbine Wheel',
    warranty: '1 Year Unlimited Mileage',
    easeOfInstallation: 'Professional Recommended',
    performanceGain: '+140 to +220 HP Capable of Supporting up to 850 WHP on E85',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 97,
    compatibleVehicles: ['Toyota GR Supra', 'BMW M4 Competition'],
    description: 'Engineered for street drivability with zero turbo lag and tremendous top-end pulling power. Retains OEM twin-scroll manifold geometry for instant spool.',
    reviews: [
      {
        id: 'r19',
        author: 'Alexandre Renoir',
        verifiedBuyer: true,
        rating: 5,
        date: '1 month ago',
        comment: 'Spools almost as fast as stock but pulls like a freight train all the way to 7200 RPM. Absolute rocket ship.',
        pros: 'Massive horsepower overhead, fast transient spool, OEM fitment',
        cons: 'Requires upgraded downpipe and custom ECU tune to unleash potential'
      }
    ]
  },

  // EXHAUST SYSTEMS
  {
    id: 'akrapovic-titanium-evolution',
    name: 'Akrapovič Evolution Line Titanium Active Valved Exhaust System',
    category: 'Exhaust Systems',
    brand: 'Akrapovič',
    partNumber: 'S-PO/TI/16H',
    price: 6450,
    imageUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80',
    overallRating: 4.9,
    reviewCount: 940,
    verifiedBuyerScore: 99,
    durabilityScore: 9.8,
    buildMaterial: 'Proprietary Ultra-High Purity Titanium with Carbon Fiber Tips',
    warranty: '2 Years Manufacturer Warranty',
    easeOfInstallation: 'Advanced DIY',
    performanceGain: '+22 HP, +26 lb-ft Torque, and -28.4 lbs Weight Reduction',
    noiseVibrationHarshness: 'Sport Aggressive',
    qualityScore: 99,
    compatibleVehicles: ['Porsche 911 GT3 RS', 'Corvette Z06 C8', 'BMW M4 Competition', 'Audi RS6 Avant'],
    description: 'Slovenian acoustic and metallurgical perfection. Aerospace-grade titanium alloy construction offering an intoxicating F1-inspired tone with switchable drone-free valves.',
    reviews: [
      {
        id: 'r20',
        author: 'Soren Lindqvist',
        verifiedBuyer: true,
        rating: 5,
        date: '2 months ago',
        comment: 'Worth every single penny. The howling acoustic pitch above 6,000 RPM brings chills. The titanium welds look like jewelry.',
        pros: 'Exceptional exotic tone, massive 28 lb weight drop, flawless robotic welds',
        cons: 'Significant premium pricing'
      }
    ]
  }
];

export const PART_PRESET_COMPARISONS = [
  {
    title: 'Top Big Brake Kits: Brembo GT vs StopTech Trophy vs PowerStop',
    description: 'Comparing stopping power, thermal endurance, material metallurgy, and buyer reviews.',
    partIds: ['brembo-gt-bbk', 'stoptech-trophy-sport', 'powerstop-track-day-spec']
  },
  {
    title: 'Track Coilovers: KW V3 Clubsport vs Öhlins DFV vs BC Racing',
    description: 'Bespoke motorsport valving and stainless durability vs high-value street/track setup.',
    partIds: ['kw-v3-clubsport', 'ohlins-road-track', 'bc-racing-br-series']
  },
  {
    title: 'High Performance Tires: Cup 2 R vs ExtremeContact Force',
    description: 'Outright qualifying 1-lap record grip vs 200TW endurance durability.',
    partIds: ['michelin-cup-2-r', 'continental-extremecontact-force']
  },
  {
    title: 'Aero & Unsprung Mass: BBS Forged FI-R vs APR Carbon Wing',
    description: 'Lightweight forged wheel dynamics vs functional circuit downforce.',
    partIds: ['bbs-fir-forged-wheels', 'apr-gt250-carbon-wing']
  },
  {
    title: 'Forced Induction & Heat Management: Pure900 Turbo vs CSF Intercooler',
    description: 'Hybrid turbocharger boost capacity paired with high-efficiency thermal charge cooling.',
    partIds: ['pure900-hybrid-turbo', 'csf-triple-core-intercooler']
  }
];
