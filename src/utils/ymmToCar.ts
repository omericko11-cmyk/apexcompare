import { Car } from '../types';
import { INITIAL_CARS } from '../data/carsData';

/**
 * Converts a selected vehicle from the YMM (Year-Make-Model) database into a full benchmark Car object
 * compatible with the Car Comparison View, Build Your Own Garage, and Drag Race Simulator.
 */
export function convertYmmToCar(params: {
  year: number;
  make: string;
  model: string;
  trim: string;
  engine?: string;
  drivetrain?: string;
  bodyType?: string;
  imageUrl?: string;
}): Car {
  const {
    year,
    make,
    model,
    trim,
    engine = 'High Performance Tuned Powertrain',
    drivetrain = 'RWD',
    bodyType = 'Coupe',
    imageUrl = ''
  } = params;

  // Clean strings
  const cleanMake = (make || 'Vehicle').trim();
  const cleanModel = (model || 'Custom').trim();
  const cleanTrim = (trim || 'Performance Spec').trim();
  const cleanId = `ymm-${year}-${cleanMake.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${cleanModel.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${cleanTrim.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

  // Check if an existing reference car in INITIAL_CARS matches for high precision
  // STRICT: Only match if the reference vehicle is from the same era/generation (+- 4 years max)
  const searchKey = `${cleanMake} ${cleanModel}`.toLowerCase();
  const existingMatch = INITIAL_CARS.find(c => {
    const key = `${c.make} ${c.model}`.toLowerCase();
    const nameMatch = searchKey.includes(key) || key.includes(searchKey);
    const yearMatch = Math.abs(c.year - year) <= 4;
    return nameMatch && yearMatch;
  });

  // Extract HP from engine string if present, e.g. "(382 HP)"
  let extractedHp = 0;
  const hpMatch = engine.match(/\((\d{3,4})\s*HP\)/i);
  if (hpMatch && hpMatch[1]) {
    extractedHp = parseInt(hpMatch[1], 10);
  }

  // Base physics derivation
  let hp = extractedHp;
  let torque = 0;
  let weight = 3450;
  let price = 0;
  let acceleration060 = 3.8;
  let quarterMile = 12.1;
  let maxSpeed = 168;
  let downforce = 280;
  let downforceSpeedMph = 145;
  let lapTime = '7:38.20';
  let lapTimeSeconds = 458.2;
  let transmission = 'Automatic / Dual-Clutch';
  let category: Car['category'] = 'Sports Car';

  if (existingMatch) {
    // Inherit proven track metrics from genuine same-generation vehicle
    hp = extractedHp || existingMatch.hp;
    torque = existingMatch.torque;
    weight = existingMatch.weight;
    price = existingMatch.price;
    acceleration060 = existingMatch.acceleration060;
    quarterMile = existingMatch.quarterMile;
    maxSpeed = existingMatch.maxSpeed;
    downforce = existingMatch.downforce;
    downforceSpeedMph = existingMatch.downforceSpeedMph;
    lapTime = existingMatch.lapTime;
    lapTimeSeconds = existingMatch.lapTimeSeconds;
    category = existingMatch.category;
    transmission = existingMatch.transmission;
  } else {
    // Determine category, era-accurate physics, and realistic current market price (2025/2026)
    const lowerMake = cleanMake.toLowerCase();
    const lowerModel = cleanModel.toLowerCase();
    const lowerBody = (bodyType || '').toLowerCase();

    // Specific Legendary & Collector Vehicles with Current Market Pricing & Specs
    if (lowerModel.includes('carrera gt')) {
      category = 'Supercar';
      hp = hp || 603;
      torque = 435;
      weight = 3042;
      price = 1280000;
      acceleration060 = 3.5;
      quarterMile = 11.2;
      maxSpeed = 205;
      downforce = 450;
      downforceSpeedMph = 150;
      lapTime = '7:28.71';
      lapTimeSeconds = 448.71;
      transmission = '6-Speed Manual with Beechwood Knob';
    } else if (lowerModel.includes('918')) {
      category = 'Hypercar';
      hp = hp || 887;
      torque = 944;
      weight = 3690;
      price = 1720000;
      acceleration060 = 2.2;
      quarterMile = 9.8;
      maxSpeed = 214;
      downforce = 875;
      downforceSpeedMph = 155;
      lapTime = '6:57.00';
      lapTimeSeconds = 417.0;
      transmission = '7-Speed PDK Dual-Clutch';
    } else if (lowerModel.includes('laferrari')) {
      category = 'Hypercar';
      hp = hp || 950;
      torque = 664;
      weight = 3495;
      price = 3550000;
      acceleration060 = 2.4;
      quarterMile = 9.7;
      maxSpeed = 218;
      downforce = 800;
      downforceSpeedMph = 150;
      lapTime = '6:59.00';
      lapTimeSeconds = 419.0;
      transmission = '7-Speed F1 Dual-Clutch';
    } else if (lowerModel.includes('enzo')) {
      category = 'Supercar';
      hp = hp || 651;
      torque = 485;
      weight = 3260;
      price = 3650000;
      acceleration060 = 3.1;
      quarterMile = 11.0;
      maxSpeed = 221;
      downforce = 775;
      downforceSpeedMph = 186;
      lapTime = '7:25.21';
      lapTimeSeconds = 445.21;
      transmission = '6-Speed F1 Electrohydraulic';
    } else if (lowerModel.includes('f40')) {
      category = 'Supercar';
      hp = hp || 471;
      torque = 426;
      weight = 2754;
      price = 2650000;
      acceleration060 = 3.8;
      quarterMile = 11.5;
      maxSpeed = 201;
      downforce = 420;
      downforceSpeedMph = 150;
      lapTime = '7:40.00';
      lapTimeSeconds = 460.0;
      transmission = '5-Speed Gated Manual';
    } else if (lowerModel === 'p1' || lowerModel.includes('mclaren p1')) {
      category = 'Hypercar';
      hp = hp || 903;
      torque = 664;
      weight = 3280;
      price = 1680000;
      acceleration060 = 2.6;
      quarterMile = 9.8;
      maxSpeed = 217;
      downforce = 1320;
      downforceSpeedMph = 160;
      lapTime = '6:47.00';
      lapTimeSeconds = 407.0;
      transmission = '7-Speed SSG Dual-Clutch';
    } else if (lowerModel.includes('f1') && lowerMake.includes('mclaren')) {
      category = 'Hypercar';
      hp = hp || 618;
      torque = 479;
      weight = 2509;
      price = 18500000;
      acceleration060 = 3.2;
      quarterMile = 11.1;
      maxSpeed = 240;
      downforce = 350;
      downforceSpeedMph = 150;
      lapTime = '7:11.00';
      lapTimeSeconds = 431.0;
      transmission = '6-Speed Transverse Manual';
    } else if (lowerModel.includes('lfa')) {
      category = 'Supercar';
      hp = hp || 563;
      torque = 354;
      weight = 3263;
      price = cleanTrim.toLowerCase().includes('nürburgring') || cleanTrim.toLowerCase().includes('nurburgring') ? 1280000 : 795000;
      acceleration060 = 3.6;
      quarterMile = 11.4;
      maxSpeed = 202;
      downforce = 480;
      downforceSpeedMph = 140;
      lapTime = '7:14.64';
      lapTimeSeconds = 434.64;
      transmission = '6-Speed ASG Automated Sequential';
    } else if (lowerModel.includes('veyron')) {
      category = 'Hypercar';
      hp = hp || 1001;
      torque = 922;
      weight = 4162;
      price = 1780000;
      acceleration060 = 2.5;
      quarterMile = 10.1;
      maxSpeed = 253;
      downforce = 750;
      downforceSpeedMph = 155;
      lapTime = '7:40.00';
      lapTimeSeconds = 460.0;
      transmission = '7-Speed Dual-Clutch';
    } else if (lowerModel === 'gt' && lowerMake.includes('ford')) {
      if (year <= 2007) {
        category = 'Supercar';
        hp = hp || 550;
        torque = 500;
        weight = 3485;
        price = 375000;
        acceleration060 = 3.4;
        quarterMile = 11.2;
        maxSpeed = 205;
        downforce = 280;
        downforceSpeedMph = 150;
        lapTime = '7:40.00';
        lapTimeSeconds = 460.0;
        transmission = '6-Speed Ricardo Manual';
      } else {
        category = 'Supercar';
        hp = hp || 660;
        torque = 550;
        weight = 3354;
        price = 925000;
        acceleration060 = 2.9;
        quarterMile = 10.8;
        maxSpeed = 216;
        downforce = 820;
        downforceSpeedMph = 150;
        lapTime = '6:59.80';
        lapTimeSeconds = 419.8;
        transmission = '7-Speed Dual-Clutch';
      }
    } else if (lowerModel.includes('supra')) {
      if (year <= 2002) {
        category = 'Sports Car';
        hp = hp || 320;
        torque = 315;
        weight = 3417;
        price = 94000;
        acceleration060 = 4.6;
        quarterMile = 13.1;
        maxSpeed = 155;
        downforce = 190;
        downforceSpeedMph = 140;
        lapTime = '8:10.00';
        lapTimeSeconds = 490.0;
        transmission = '6-Speed Getrag Manual (V160)';
      } else {
        category = 'Sports Car';
        hp = hp || 382;
        torque = 368;
        weight = 3400;
        price = year >= 2023 ? 54500 : 46500;
        acceleration060 = 3.9;
        quarterMile = 12.1;
        maxSpeed = 160;
        downforce = 220;
        downforceSpeedMph = 145;
        lapTime = '7:52.00';
        lapTimeSeconds = 472.0;
        transmission = '8-Speed ZF Sport Automatic';
      }
    } else if (lowerModel.includes('nsx')) {
      if (year <= 2005) {
        category = 'Supercar';
        hp = hp || 290;
        torque = 224;
        weight = 3064;
        price = year >= 2002 ? 122000 : 88000;
        acceleration060 = 4.8;
        quarterMile = 13.3;
        maxSpeed = 175;
        downforce = 160;
        downforceSpeedMph = 140;
        lapTime = '8:05.00';
        lapTimeSeconds = 485.0;
        transmission = '6-Speed Manual';
      } else {
        category = 'Supercar';
        hp = hp || 600;
        torque = 492;
        weight = 3895;
        price = year >= 2022 ? 208000 : 138000;
        acceleration060 = 2.7;
        quarterMile = 10.8;
        maxSpeed = 191;
        downforce = 420;
        downforceSpeedMph = 155;
        lapTime = '7:22.00';
        lapTimeSeconds = 442.0;
        transmission = '9-Speed Dual-Clutch';
      }
    } else if (lowerModel.includes('integra')) {
      category = 'Sports Car';
      hp = hp || 195;
      torque = 130;
      weight = 2639;
      price = year <= 2001 ? 52000 : 47500;
      acceleration060 = 6.2;
      quarterMile = 14.8;
      maxSpeed = 145;
      downforce = 90;
      downforceSpeedMph = 120;
      lapTime = '8:35.00';
      lapTimeSeconds = 515.0;
      transmission = '5-Speed Manual w/ Helical LSD';
    } else if (lowerModel.includes('skyline')) {
      category = 'Sports Car';
      hp = hp || 327;
      torque = 293;
      weight = 3439;
      price = year >= 1999 ? 165000 : 56000;
      acceleration060 = 4.6;
      quarterMile = 12.8;
      maxSpeed = 165;
      downforce = 220;
      downforceSpeedMph = 155;
      lapTime = '7:52.00';
      lapTimeSeconds = 472.0;
      transmission = '6-Speed Getrag Manual';
    } else if (lowerModel.includes('rx-7') || lowerModel.includes('rx7')) {
      category = 'Sports Car';
      hp = hp || 276;
      torque = 232;
      weight = 2800;
      price = cleanTrim.toLowerCase().includes('spirit r') ? 92000 : 46000;
      acceleration060 = 4.9;
      quarterMile = 13.5;
      maxSpeed = 160;
      downforce = 140;
      downforceSpeedMph = 140;
      lapTime = '8:06.00';
      lapTimeSeconds = 486.0;
      transmission = '5-Speed Manual';
    } else if (lowerMake.includes('ferrari') || lowerMake.includes('lamborghini') || lowerMake.includes('mclaren')) {
      category = 'Supercar';
      hp = hp || 680;
      price = year < 2005 ? 175000 : year < 2015 ? 205000 : year < 2021 ? 255000 : 325000;
      weight = 3300;
      acceleration060 = 2.8;
      quarterMile = 10.4;
      maxSpeed = 205;
      downforce = 850;
      lapTime = '7:05.10';
      lapTimeSeconds = 425.1;
    } else if (lowerMake.includes('porsche')) {
      category = lowerModel.includes('gt3') || lowerModel.includes('rs') ? 'Track Special' : 'Sports Car';
      if (year <= 1998) {
        hp = hp || 408;
        price = 152000; // Air-cooled 964/993 market average
        weight = 3040;
        acceleration060 = 4.3;
        quarterMile = 12.3;
        maxSpeed = 180;
        downforce = 280;
        lapTime = '7:58.00';
        lapTimeSeconds = 478.0;
        transmission = '6-Speed Manual';
      } else if (year <= 2005) {
        hp = hp || 381;
        price = lowerModel.includes('gt3') || lowerModel.includes('turbo') ? 105000 : 41000;
        weight = 3040;
        acceleration060 = 4.3;
        quarterMile = 12.3;
        maxSpeed = 190;
        downforce = 320;
        lapTime = '7:54.00';
        lapTimeSeconds = 474.0;
        transmission = '6-Speed Manual';
      } else {
        hp = hp || 475;
        price = lowerModel.includes('gt3')
          ? (year >= 2022 ? 238000 : 168000)
          : (year < 2015 ? 78000 : year < 2020 ? 108000 : 148000);
        weight = 3280;
        acceleration060 = 3.2;
        quarterMile = 11.2;
        maxSpeed = 188;
        downforce = 620;
        lapTime = '7:18.40';
        lapTimeSeconds = 438.4;
      }
    } else if (lowerMake.includes('tesla') || lowerMake.includes('rivian') || lowerMake.includes('lucid')) {
      category = 'Electric/EV';
      hp = hp || 650;
      price = year < 2020 ? 31000 : year < 2023 ? 49000 : 71000;
      weight = 4600;
      acceleration060 = 2.5;
      quarterMile = 10.2;
      maxSpeed = 162;
      downforce = 220;
      lapTime = '7:35.00';
      lapTimeSeconds = 455.0;
    } else if (lowerMake.includes('dodge') || (lowerMake.includes('ford') && lowerModel.includes('mustang')) || (lowerMake.includes('chevrolet') && lowerModel.includes('camaro'))) {
      category = 'Muscle';
      hp = hp || 485;
      price = lowerModel.includes('viper')
        ? (year >= 2013 ? 162000 : 72000)
        : (year < 1995 ? 24000 : year < 2005 ? 26500 : year < 2015 ? 31000 : year < 2021 ? 42000 : 56000);
      weight = 3850;
      acceleration060 = 4.1;
      quarterMile = 12.2;
      maxSpeed = 165;
      downforce = 250;
      lapTime = '7:48.00';
      lapTimeSeconds = 468.0;
    } else if (lowerBody.includes('sedan') || lowerModel.includes('m3') || lowerModel.includes('m5') || lowerModel.includes('amg')) {
      category = 'Performance Sedan';
      hp = hp || 470;
      price = year < 1995 ? 54000 : year < 2005 ? 39000 : year < 2015 ? 36000 : year < 2021 ? 54000 : 74000;
      weight = 3900;
      acceleration060 = 3.6;
      quarterMile = 11.7;
      maxSpeed = 180;
      downforce = 280;
      lapTime = '7:32.00';
      lapTimeSeconds = 452.0;
    } else if (lowerBody.includes('hatch') || lowerModel.includes('type r') || lowerModel.includes('gti')) {
      category = 'Hot Hatch';
      hp = hp || 315;
      price = year < 2005 ? 29000 : year < 2015 ? 19500 : year < 2022 ? 33500 : 44500;
      weight = 3180;
      acceleration060 = 4.9;
      quarterMile = 13.5;
      maxSpeed = 169;
      downforce = 180;
      lapTime = '7:44.80';
      lapTimeSeconds = 464.8;
    } else {
      hp = hp || 382;
      price = year < 1995 ? 32000 : year < 2005 ? 26000 : year < 2015 ? 33000 : year < 2021 ? 44500 : 57500;
      weight = 3400;
      acceleration060 = 3.9;
      quarterMile = 12.2;
      maxSpeed = 165;
      downforce = 260;
      lapTime = '7:42.00';
      lapTimeSeconds = 462.0;
    }

    torque = Math.round(hp * 0.96);
  }

  // Determine generational fallback image if not provided
  const getGenerationalFallback = (): string => {
    const m = cleanModel.toLowerCase();
    const mk = cleanMake.toLowerCase();

    if (mk.includes("ford") && (m === "gt" || m.includes("ford gt"))) {
      return year <= 2007
        ? "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/2005_Ford_GT.jpg/1280px-2005_Ford_GT.jpg"
        : "/cars/ford-gt-gen2.jpg";
    }
    if (mk.includes("toyota") && m.includes("supra")) {
      return year <= 2002
        ? "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/1994_Toyota_Supra_Turbo_front.jpg/1280px-1994_Toyota_Supra_Turbo_front.jpg"
        : "/cars/toyota-gr-supra-30.jpg";
    }
    if ((mk.includes("acura") || mk.includes("honda")) && m.includes("nsx")) {
      return year <= 2005
        ? "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/1991_Acura_NSX_in_Formula_Red.jpg/1280px-1991_Acura_NSX_in_Formula_Red.jpg"
        : "/cars/acura-nsx-type-s.jpg";
    }
    if ((mk.includes("acura") || mk.includes("honda")) && m.includes("integra")) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Acura_Integra_Type_R.jpg/1280px-Acura_Integra_Type_R.jpg";
    }
    if (m.includes("carrera gt")) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg/1280px-Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg";
    }
    if (m.includes("918")) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg/1280px-2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg";
    }
    if (m.includes("laferrari")) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/LaFerrari_in_Geneva_2013.jpg/1280px-LaFerrari_in_Geneva_2013.jpg";
    }
    if (m.includes("lfa")) {
      return "/cars/lexus-lfa-nurburgring.jpg";
    }
    if (m.includes("skyline") || (m.includes("gt-r") && year <= 2002)) {
      return "/cars/nissan-skyline-gtr-r34.jpg";
    }
    if (m.includes("rx-7") || m.includes("rx7")) {
      return "/cars/mazda-rx7-fd-spirit-r.jpg";
    }
    return 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80';
  };

  const resolvedImageUrl = imageUrl && imageUrl.trim() !== '' && !imageUrl.includes('unsplash')
    ? imageUrl
    : (existingMatch ? existingMatch.imageUrl : getGenerationalFallback());

  // Validate drivetrain
  const validDrivetrain: Car['drivetrain'] = 
    drivetrain === 'AWD' ? 'AWD' : 
    drivetrain === 'FWD' ? 'FWD' : 'RWD';

  return {
    id: cleanId,
    make: cleanMake,
    model: cleanModel,
    year,
    trim: cleanTrim,
    category,
    price,
    hp,
    torque,
    maxSpeed,
    weight,
    acceleration060,
    quarterMile,
    engine,
    drivetrain: validDrivetrain,
    transmission,
    fuelEconomy: '19 / 27 MPG',
    brakingDistance600: 98,
    lapTime,
    lapTimeSeconds,
    downforce,
    downforceSpeedMph,
    cargoCapacity: 10.5,
    warranty: '3 Years / 36,000 Miles',
    imageUrl: resolvedImageUrl,
    badge: cleanModel.toLowerCase().includes('carrera gt')
      ? 'V10 Halo Supercar'
      : cleanModel.toLowerCase().includes('918')
        ? 'Holy Trinity Hypercar'
        : (cleanModel.toLowerCase().includes('gt') && year <= 2007)
          ? 'Retro Supercharged V8'
          : `YMM ${year} Spec`,
    description: `Configured from Year-Make-Model NHTSA database: ${year} ${cleanMake} ${cleanModel} with ${cleanTrim} package.`,
    isCarImagerySynced: Boolean(resolvedImageUrl && !resolvedImageUrl.includes('unsplash')),
    carImagerySource: 'YMM Relational Database + CarImagery API',
    carImageryTimestamp: new Date().toLocaleTimeString()
  };
}
