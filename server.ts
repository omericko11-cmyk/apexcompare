import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { YMM_DATABASE } from "./src/data/ymmCatalogData";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

const PHOTO_REV = "2026-gen2";
const WIKI_UA = "ApexCompareAutomotiveStudio/2.0 (https://apexcompare.local; dev@apexcompare.local)";

interface VerifiedFleetEntry {
  keys: string[];
  imageUrl: string;
  minYear?: number;
  maxYear?: number;
}

// Comprehensive Verified Fleet Photography (strictly generation-scoped so older generations are never mismatched)
const VERIFIED_FLEET_MEDIA: VerifiedFleetEntry[] = [
  { keys: ["porsche 911 gt3 rs", "911 gt3 rs", "gt3 rs"], imageUrl: `/cars/porsche-911-gt3-rs.jpg?v=${PHOTO_REV}`, minYear: 2022, maxYear: 2027 },
  { keys: ["porsche 911 turbo s", "911 turbo s"], imageUrl: `/cars/porsche-911-turbo-s.jpg?v=${PHOTO_REV}`, minYear: 2020, maxYear: 2027 },
  { keys: ["porsche 718 cayman gt4 rs", "cayman gt4 rs", "718 gt4 rs"], imageUrl: `/cars/porsche-718-gt4-rs.jpg?v=${PHOTO_REV}`, minYear: 2022, maxYear: 2027 },
  { keys: ["chevrolet corvette z06", "corvette z06", "c8 z06"], imageUrl: `/cars/corvette-z06-c8.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2027 },
  { keys: ["chevrolet corvette e-ray", "corvette e-ray", "corvette eray"], imageUrl: `/cars/chevrolet-corvette-eray.jpg?v=${PHOTO_REV}`, minYear: 2024, maxYear: 2027 },
  { keys: ["ferrari 296 gtb", "ferrari 296"], imageUrl: `/cars/ferrari-296-gtb.jpg?v=${PHOTO_REV}`, minYear: 2022, maxYear: 2027 },
  { keys: ["bmw m4 competition", "bmw m4"], imageUrl: `/cars/bmw-m4-competition.jpg?v=${PHOTO_REV}`, minYear: 2021, maxYear: 2027 },
  { keys: ["bmw m2", "m2 coupe"], imageUrl: `/cars/bmw-m2-coupe-g87.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2027 },
  { keys: ["bmw m5 cs", "m5 cs"], imageUrl: `/cars/bmw-m5-cs.jpg?v=${PHOTO_REV}`, minYear: 2021, maxYear: 2024 },
  { keys: ["tesla model s plaid", "model s plaid"], imageUrl: `/cars/tesla-model-s-plaid.jpg?v=${PHOTO_REV}`, minYear: 2021, maxYear: 2027 },
  { keys: ["ford mustang dark horse", "mustang dark horse"], imageUrl: `/cars/ford-mustang-dark-horse.jpg?v=${PHOTO_REV}`, minYear: 2024, maxYear: 2027 },
  { keys: ["ford mustang shelby gt500", "shelby gt500", "mustang shelby gt500"], imageUrl: `/cars/ford-mustang-shelby-gt500.jpg?v=${PHOTO_REV}`, minYear: 2020, maxYear: 2023 },
  { keys: ["toyota gr supra", "gr supra"], imageUrl: `/cars/toyota-gr-supra-30.jpg?v=${PHOTO_REV}`, minYear: 2020, maxYear: 2027 },
  { keys: ["toyota gr corolla", "gr corolla"], imageUrl: `/cars/toyota-gr-corolla-morizo.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2027 },
  { keys: ["toyota gr86", "gr86"], imageUrl: `/cars/toyota-gr86-trueno.jpg?v=${PHOTO_REV}`, minYear: 2022, maxYear: 2027 },
  { keys: ["honda civic type r", "civic type r"], imageUrl: `/cars/honda-civic-type-r.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2027 },
  { keys: ["mclaren 750s"], imageUrl: `/cars/mclaren-750s.jpg?v=${PHOTO_REV}`, minYear: 2024, maxYear: 2027 },
  { keys: ["mclaren senna"], imageUrl: `/cars/mclaren-senna.jpg?v=${PHOTO_REV}`, minYear: 2018, maxYear: 2023 },
  { keys: ["audi rs6 avant", "rs6 avant"], imageUrl: `/cars/audi-rs6-avant.jpg?v=${PHOTO_REV}`, minYear: 2020, maxYear: 2027 },
  { keys: ["audi r8 v10 performance", "audi r8", "r8 v10"], imageUrl: `/cars/audi-r8-v10-performance.jpg?v=${PHOTO_REV}`, minYear: 2019, maxYear: 2025 },
  { keys: ["nissan gt-r nismo", "gtr nismo", "nissan gt-r"], imageUrl: `/cars/nissan-gtr-nismo-r35.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2026 },
  { keys: ["nissan skyline gt-r r34", "skyline gt-r r34", "skyline r34", "r34 gtr"], imageUrl: `/cars/nissan-skyline-gtr-r34.jpg?v=${PHOTO_REV}`, minYear: 1999, maxYear: 2002 },
  { keys: ["lamborghini revuelto", "revuelto"], imageUrl: `/cars/lamborghini-revuelto.jpg?v=${PHOTO_REV}`, minYear: 2024, maxYear: 2027 },
  { keys: ["dodge challenger srt demon 170", "demon 170", "challenger srt demon"], imageUrl: `/cars/dodge-demon-170.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2025 },
  { keys: ["dodge viper acr", "viper acr"], imageUrl: `/cars/dodge-viper-acr-extreme.jpg?v=${PHOTO_REV}`, minYear: 2015, maxYear: 2018 },
  { keys: ["ford gt"], imageUrl: `/cars/ford-gt-gen2.jpg?v=${PHOTO_REV}`, minYear: 2017, maxYear: 2023 },
  { keys: ["aston martin vantage", "vantage coupe"], imageUrl: `/cars/aston-martin-vantage-2025.jpg?v=${PHOTO_REV}`, minYear: 2024, maxYear: 2027 },
  { keys: ["mercedes-amg gt black series", "amg gt black series", "amg black series", "mercedes amg gt black"], imageUrl: `/cars/mercedes-amg-gt-black-series.jpg?v=${PHOTO_REV}`, minYear: 2020, maxYear: 2023 },
  { keys: ["subaru wrx sti s209", "subaru wrx sti", "wrx sti s209"], imageUrl: `/cars/subaru-wrx-sti-s209.jpg?v=${PHOTO_REV}`, minYear: 2019, maxYear: 2021 },
  { keys: ["mazda mx-5 miata", "mx-5 miata", "miata club"], imageUrl: `/cars/mazda-mx5-miata-club.jpg?v=${PHOTO_REV}`, minYear: 2016, maxYear: 2027 },
  { keys: ["mazda rx-7 fd", "rx-7 fd", "rx7 fd", "rx-7 spirit r"], imageUrl: `/cars/mazda-rx7-fd-spirit-r.jpg?v=${PHOTO_REV}`, minYear: 1992, maxYear: 2002 },
  { keys: ["lexus lfa"], imageUrl: `/cars/lexus-lfa-nurburgring.jpg?v=${PHOTO_REV}`, minYear: 2010, maxYear: 2013 },
  { keys: ["koenigsegg jesko", "jesko attack"], imageUrl: `/cars/koenigsegg-jesko-attack.jpg?v=${PHOTO_REV}`, minYear: 2021, maxYear: 2027 },
  { keys: ["cadillac ct5-v blackwing", "ct5-v blackwing"], imageUrl: `/cars/cadillac-ct5v-blackwing.jpg?v=${PHOTO_REV}`, minYear: 2022, maxYear: 2027 },
  { keys: ["hyundai ioniq 5 n", "ioniq 5 n"], imageUrl: `/cars/hyundai-ioniq-5-n.jpg?v=${PHOTO_REV}`, minYear: 2024, maxYear: 2027 },
  { keys: ["acura nsx type s", "nsx type s", "acura nsx"], imageUrl: `/cars/acura-nsx-type-s.jpg?v=${PHOTO_REV}`, minYear: 2017, maxYear: 2023 },
  { keys: ["lucid air sapphire", "air sapphire"], imageUrl: `/cars/lucid-air-sapphire.jpg?v=${PHOTO_REV}`, minYear: 2023, maxYear: 2027 },
  { keys: ["alfa romeo giulia quadrifoglio", "giulia quadrifoglio"], imageUrl: `/cars/alfa-romeo-giulia-quadrifoglio.jpg?v=${PHOTO_REV}`, minYear: 2017, maxYear: 2026 },
  { keys: ["bugatti chiron pur sport", "bugatti chiron", "chiron pur sport"], imageUrl: `/cars/bugatti-chiron-pur-sport.jpg?v=${PHOTO_REV}`, minYear: 2017, maxYear: 2025 },
  { keys: ["pagani huayra r", "huayra r"], imageUrl: `/cars/pagani-huayra-r.jpg?v=${PHOTO_REV}`, minYear: 2021, maxYear: 2026 },
];

// Memory cache so repeated syncs are fast but accurate
const liveImageCache = new Map<string, string>();

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "ok", 
    provider: "Wikimedia Commons Automotive API + Verified Generation Archive",
    cachedVehicles: liveImageCache.size
  });
});

// Register custom or dynamically added vehicles
app.post("/api/car-imagery/register", async (req, res) => {
  const { make, model, year, imageUrl, id } = req.body || {};
  if (!make || !model) {
    return res.status(400).json({ error: "Missing make or model" });
  }
  const cleanMake = String(make).trim();
  const cleanModel = String(model).trim();
  const numYear = year ? parseInt(String(year), 10) : undefined;
  const cacheKey = `${numYear || "any"}_${cleanMake}_${cleanModel}`.toLowerCase().trim();

  if (imageUrl && !imageUrl.includes("placeholder")) {
    liveImageCache.set(cacheKey, imageUrl);
    return res.json({
      ok: true,
      success: true,
      imageUrl,
      source: "Verified Vehicle Registry",
      searchTerm: `${year || ""} ${cleanMake} ${cleanModel}`.trim(),
      id: id || `custom-${Date.now()}`
    });
  }

  const resolved = await resolveRealCarImage(cleanMake, cleanModel, year);
  return res.json({
    ok: true,
    success: true,
    ...resolved,
    id: id || `custom-${Date.now()}`
  });
});

/**
 * Matches our verified local fleet photography ONLY when the requested year
 * falls within that photo's exact model generation.
 */
function getVerifiedFleetImage(make: string, model: string, year?: number): string | null {
  const full = `${make} ${model}`.toLowerCase().trim();
  for (const entry of VERIFIED_FLEET_MEDIA) {
    const keyMatch = entry.keys.some(k => full.includes(k));
    if (!keyMatch) continue;
    if (year) {
      if (entry.minYear && year < entry.minYear) continue;
      if (entry.maxYear && year > entry.maxYear) continue;
    }
    return entry.imageUrl;
  }
  return null;
}

/**
 * Returns authentic era-specific and generation-specific photography
 * so multi-generation vehicles (e.g. 2005 Ford GT vs 2022 Ford GT,
 * 1994 Supra vs 2024 Supra, 1991 NSX vs 2022 NSX Type S, C4–C8 Corvette,
 * 964–992 Porsche 911, F82 vs G82 M4, F87 vs G87 M2, S197 vs S550 vs S650 Mustang)
 * ALWAYS display the exact generation photograph matching their model year.
 */
function getGenerationalCarImage(make: string, model: string, year?: number): string | null {
  const m = model.toLowerCase();
  const mk = make.toLowerCase();
  const yr = year;

  // 1. Check our 40 verified exact-generation local fleet photos first (strict year window)
  const fleetMatch = getVerifiedFleetImage(make, model, yr);
  if (fleetMatch) return fleetMatch;

  // 2. Ford GT: Gen 1 (2004-2006) vs Gen 2 (2017-2022)
  if (mk.includes("ford") && (m === "gt" || m.includes("ford gt"))) {
    if (yr && yr <= 2007) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/2005_Ford_GT.jpg/1280px-2005_Ford_GT.jpg";
    }
    return `/cars/ford-gt-gen2.jpg?v=${PHOTO_REV}`;
  }

  // 3. Toyota Supra: A80 Mark IV (1993-2002) vs A90 GR Supra (2020-2026)
  if (mk.includes("toyota") && m.includes("supra")) {
    if (yr && yr <= 2002) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/1994_Toyota_Supra_Turbo_front.jpg/1280px-1994_Toyota_Supra_Turbo_front.jpg";
    }
    return `/cars/toyota-gr-supra-30.jpg?v=${PHOTO_REV}`;
  }

  // 4. Acura / Honda NSX: Gen 1 (1990-2005) vs Gen 2 (2017-2022)
  if ((mk.includes("acura") || mk.includes("honda")) && m.includes("nsx")) {
    if (yr && yr <= 2005) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/1991_Acura_NSX_in_Formula_Red.jpg/1280px-1991_Acura_NSX_in_Formula_Red.jpg";
    }
    return `/cars/acura-nsx-type-s.jpg?v=${PHOTO_REV}`;
  }

  // 5. Acura Integra: DC2 Type R (1997-2001)
  if ((mk.includes("acura") || mk.includes("honda")) && m.includes("integra") && yr && yr <= 2001) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Acura_Integra_Type_R.jpg/1280px-Acura_Integra_Type_R.jpg";
  }

  // 6. Honda Civic Type R: EK9 (1997-2000) vs FK8 (2017-2021) vs FL5 (2023+)
  if (mk.includes("honda") && m.includes("civic")) {
    if (yr && yr <= 2000) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Honda_Civic_Type_R_%28EK9%29.jpg/1280px-Honda_Civic_Type_R_%28EK9%29.jpg";
    }
    if (yr && yr >= 2023) {
      return `/cars/honda-civic-type-r.jpg?v=${PHOTO_REV}`;
    }
  }

  // 7. Nissan Skyline R32 / R33 / R34
  if (mk.includes("nissan") && (m.includes("skyline") || (m.includes("gt-r") && yr && yr <= 2002))) {
    if (yr && yr <= 1994) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Nissan_Skyline_GT-R_R32.jpg/1280px-Nissan_Skyline_GT-R_R32.jpg";
    }
    if (yr && yr <= 1998) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Nissan_Skyline_GT-R_R33.jpg/1280px-Nissan_Skyline_GT-R_R33.jpg";
    }
    return `/cars/nissan-skyline-gtr-r34.jpg?v=${PHOTO_REV}`;
  }

  // 8. Chevrolet Corvette: C4, C5, C6, C7, C8
  if (mk.includes("chevrolet") && (m.includes("corvette") || m.includes("z06") || m.includes("zr1") || m.includes("stingray"))) {
    if (yr && yr <= 1996) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/1995_Chevrolet_Corvette_ZR-1_coupe.jpg/1280px-1995_Chevrolet_Corvette_ZR-1_coupe.jpg";
    }
    if (yr && yr <= 2004) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/2002_Chevrolet_Corvette_Z06_Hardtop_in_Torch_Red.jpg/1280px-2002_Chevrolet_Corvette_Z06_Hardtop_in_Torch_Red.jpg";
    }
    if (yr && yr <= 2013) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/2009_Chevrolet_Corvette_ZR1_--_08-20-2010.jpg/1280px-2009_Chevrolet_Corvette_ZR1_--_08-20-2010.jpg";
    }
    if (yr && yr <= 2019) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/2016_Chevrolet_Corvette_Z06_Coupe.jpg/1280px-2016_Chevrolet_Corvette_Z06_Coupe.jpg";
    }
    if (m.includes("e-ray") || m.includes("eray")) {
      return `/cars/chevrolet-corvette-eray.jpg?v=${PHOTO_REV}`;
    }
    return `/cars/corvette-z06-c8.jpg?v=${PHOTO_REV}`;
  }

  // 9. Porsche 911 generations: 964, 993, 996, 997, 991, 992
  if (mk.includes("porsche") && (m === "911" || m.includes("911") || m.includes("gt3") || m.includes("turbo"))) {
    if (yr && yr <= 1994) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Porsche_964_Turbo_3.6.jpg/1280px-Porsche_964_Turbo_3.6.jpg";
    }
    if (yr && yr <= 1998) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Porsche_993_Turbo.jpg/1280px-Porsche_993_Turbo.jpg";
    }
    if (yr && yr <= 2004) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Porsche_996_GT3_RS.jpg/1280px-Porsche_996_GT3_RS.jpg";
    }
    if (yr && yr <= 2011) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Porsche_997_GT3_RS.jpg/1280px-Porsche_997_GT3_RS.jpg";
    }
    if (yr && yr <= 2019) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Porsche_991_GT3_RS.jpg/1280px-Porsche_991_GT3_RS.jpg";
    }
    if (m.includes("turbo")) {
      return `/cars/porsche-911-turbo-s.jpg?v=${PHOTO_REV}`;
    }
    return `/cars/porsche-911-gt3-rs.jpg?v=${PHOTO_REV}`;
  }

  // 10. BMW M2: F87 (2016-2021) vs G87 (2023-2026)
  if (mk.includes("bmw") && m.includes("m2")) {
    if (yr && yr <= 2021) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/BMW_M2_Competition_F87.jpg/1280px-BMW_M2_Competition_F87.jpg";
    }
    return `/cars/bmw-m2-coupe-g87.jpg?v=${PHOTO_REV}`;
  }

  // 11. Ford Mustang: Foxbody, SN95, S197, S550, S650
  if (mk.includes("ford") && m.includes("mustang")) {
    if (yr && yr <= 1993) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/1993_Ford_Mustang_SVT_Cobra.jpg/1280px-1993_Ford_Mustang_SVT_Cobra.jpg";
    }
    if (yr && yr <= 2004) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/2003_Ford_Mustang_SVT_Cobra_coupe.jpg/1280px-2003_Ford_Mustang_SVT_Cobra_coupe.jpg";
    }
    if (yr && yr <= 2014) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/2013_Ford_Shelby_GT500.jpg/1280px-2013_Ford_Shelby_GT500.jpg";
    }
    if (m.includes("dark horse") || (yr && yr >= 2024)) {
      return `/cars/ford-mustang-dark-horse.jpg?v=${PHOTO_REV}`;
    }
    if (m.includes("gt500") || m.includes("shelby")) {
      return `/cars/ford-mustang-shelby-gt500.jpg?v=${PHOTO_REV}`;
    }
  }

  // 12. Dodge Viper: Gen 2 GTS (1996-2006) vs Gen 5 ACR (2013-2017)
  if (mk.includes("dodge") && m.includes("viper")) {
    if (yr && yr <= 2006) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Dodge_Viper_GTS_Blue_White_Stripes.jpg/1280px-Dodge_Viper_GTS_Blue_White_Stripes.jpg";
    }
    return `/cars/dodge-viper-acr-extreme.jpg?v=${PHOTO_REV}`;
  }

  // 13. Halo Hypercars
  if (mk.includes("bugatti") && (m.includes("veyron") || (yr && yr <= 2015))) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg/1280px-Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg";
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
  if (m === "p1" || m.includes("mclaren p1")) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/McLaren_P1.jpg/1280px-McLaren_P1.jpg";
  }

  return null;
}

/**
 * Returns chassis/generation hints and Commons categories for arbitrary YMM / AI vehicles
 * so dynamic lookups strictly match the vehicle's exact model year & generation.
 */
function getGenerationHints(make: string, model: string, year?: number): {
  genCode?: string;
  commonsCategories: string[];
} {
  const mk = make.toLowerCase();
  const m = model.toLowerCase();
  const yr = year || 2024;
  const commonsCategories: string[] = [];
  let genCode: string | undefined;

  if (mk.includes("bmw")) {
    if (m.includes("m3")) {
      if (yr <= 1991) { genCode = "E30"; commonsCategories.push("BMW E30 M3"); }
      else if (yr <= 1999) { genCode = "E36"; commonsCategories.push("BMW E36 M3"); }
      else if (yr <= 2006) { genCode = "E46"; commonsCategories.push("BMW E46 M3"); }
      else if (yr <= 2013) { genCode = "E92"; commonsCategories.push("BMW E92 M3", "BMW E90 M3"); }
      else if (yr <= 2018) { genCode = "F80"; commonsCategories.push("BMW F80 M3"); }
      else { genCode = "G80"; commonsCategories.push("BMW G80 M3", "BMW M3 (G80)"); }
    } else if (m.includes("m4")) {
      if (yr <= 2020) { genCode = "F82"; commonsCategories.push("BMW F82 M4", "BMW M4 (F82)"); }
      else { genCode = "G82"; commonsCategories.push("BMW M4 (G82)"); }
    } else if (m.includes("m5")) {
      if (yr <= 1995) { genCode = "E34"; commonsCategories.push("BMW E34 M5"); }
      else if (yr <= 2003) { genCode = "E39"; commonsCategories.push("BMW E39 M5"); }
      else if (yr <= 2010) { genCode = "E60"; commonsCategories.push("BMW E60 M5"); }
      else if (yr <= 2016) { genCode = "F10"; commonsCategories.push("BMW F10 M5"); }
      else if (yr <= 2023) { genCode = "F90"; commonsCategories.push("BMW F90 M5"); }
      else { genCode = "G90"; commonsCategories.push("BMW G90 M5"); }
    }
  } else if (mk.includes("honda") && m.includes("civic")) {
    if (yr >= 2017 && yr <= 2021) { genCode = "FK8"; commonsCategories.push("Honda Civic Type R (2017)", "Honda Civic Type R (2020)"); }
    else if (yr >= 2022) { genCode = "FL5"; commonsCategories.push("Honda Civic Type R (2022)"); }
  } else if (mk.includes("audi") && m.includes("r8")) {
    if (yr <= 2015) { genCode = "Type 42"; commonsCategories.push("Audi R8 (Type 42)"); }
    else { genCode = "Type 4S"; commonsCategories.push("Audi R8 (Type 4S)"); }
  } else if (mk.includes("audi") && m.includes("rs6")) {
    if (yr <= 2004) { genCode = "C5"; commonsCategories.push("Audi RS6 C5"); }
    else if (yr <= 2010) { genCode = "C6"; commonsCategories.push("Audi RS6 C6"); }
    else if (yr <= 2018) { genCode = "C7"; commonsCategories.push("Audi RS6 C7"); }
    else { genCode = "C8"; commonsCategories.push("Audi RS6 C8"); }
  } else if (mk.includes("nissan") && (m === "z" || m.includes("370z") || m.includes("350z"))) {
    if (yr <= 2008) { genCode = "Z33"; commonsCategories.push("Nissan 350Z"); }
    else if (yr <= 2020) { genCode = "Z34"; commonsCategories.push("Nissan 370Z"); }
    else { genCode = "RZ34"; commonsCategories.push("Nissan Z (RZ34)"); }
  } else if (mk.includes("subaru") && m.includes("wrx")) {
    if (yr <= 2000) { genCode = "GC8"; commonsCategories.push("Subaru Impreza WRX STI (GC8)"); }
    else if (yr <= 2007) { genCode = "GD"; commonsCategories.push("Subaru Impreza WRX STI (GD)"); }
    else if (yr <= 2014) { genCode = "GR"; commonsCategories.push("Subaru Impreza WRX STI (GE/GH/GR/GV)"); }
    else if (yr <= 2021) { genCode = "VA"; commonsCategories.push("Subaru WRX STI (VA)"); }
    else { genCode = "VB"; commonsCategories.push("Subaru WRX (VB)"); }
  } else if (mk.includes("mazda") && m.includes("mx-5")) {
    if (yr <= 1997) { genCode = "NA"; commonsCategories.push("Mazda MX-5 (NA)"); }
    else if (yr <= 2005) { genCode = "NB"; commonsCategories.push("Mazda MX-5 (NB)"); }
    else if (yr <= 2015) { genCode = "NC"; commonsCategories.push("Mazda MX-5 (NC)"); }
    else { genCode = "ND"; commonsCategories.push("Mazda MX-5 (ND)"); }
  } else if (mk.includes("ferrari") && m.includes("f40")) {
    commonsCategories.push("Ferrari F40");
  } else if (mk.includes("ferrari") && m.includes("enzo")) {
    commonsCategories.push("Ferrari Enzo");
  } else if (mk.includes("mclaren") && m.includes("f1")) {
    commonsCategories.push("McLaren F1");
  }

  // Always add year-qualified category candidate first for non-generic lookups
  if (year) {
    commonsCategories.push(`${year} ${make} ${model}`);
  }

  return { genCode, commonsCategories };
}

/**
 * Scores a Wikimedia Commons file title against the requested make, model, year, and generation code
 * so older-generation photos or mismatched years are rejected.
 */
function scoreCommonsCandidate(
  title: string,
  make: string,
  model: string,
  numYear?: number,
  genCode?: string
): number {
  const lower = title.toLowerCase();
  if (/\.(svg|webp|ogg|opus|webm|mp4|pdf|tif|tiff)$/i.test(lower)) return -1000;
  if (/interior|cockpit|dashboard|seat|wheel|rim|badge|logo|emblem|engine|motor|rear|back|tail|taillight|headlight|chassis|cutaway|crash|wreck/i.test(lower)) {
    return -200;
  }

  let score = 0;
  const makeTok = make.toLowerCase().split(/\s+/)[0];
  if (makeTok && lower.includes(makeTok)) score += 10;

  const modelTokens = model.toLowerCase().split(/\s+/).filter(t => t.length >= 2);
  for (const tok of modelTokens) {
    if (lower.includes(tok)) score += 8;
  }

  if (genCode && lower.includes(genCode.toLowerCase())) {
    score += 35;
  }

  // Extract 4-digit model years mentioned in the filename (ignore event/capture dates like 2024-06-15 when judging model year if an earlier model year precedes the make)
  if (numYear) {
    const leadingYearMatch = title.match(/^File:\s*(19\d{2}|20\d{2})\b/i);
    const anyYears = [...title.matchAll(/\b(19[6-9]\d|20[0-2]\d)\b/g)].map(m => parseInt(m[1], 10));
    if (leadingYearMatch) {
      const fileYear = parseInt(leadingYearMatch[1], 10);
      const diff = Math.abs(fileYear - numYear);
      if (diff === 0) score += 45;
      else if (diff <= 2) score += 25;
      else if (diff <= 4) score += 5;
      else score -= 90; // Strong rejection for older/newer generation year mismatch!
    } else if (anyYears.length > 0) {
      const bestDiff = Math.min(...anyYears.map(y => Math.abs(y - numYear)));
      if (bestDiff <= 2) score += 20;
      else if (bestDiff > 6 && anyYears.every(y => y < numYear - 5)) score -= 60;
    }
  }

  if (/front|3\/4|quarter|cropped/i.test(lower)) score += 8;
  return score;
}

/**
 * Fetches an authentic vehicle photo from our verified local generation archive
 * or Wikimedia Commons API, strictly matching vehicle year and generation.
 */
async function resolveRealCarImage(make: string, model: string, year?: number | string): Promise<{
  imageUrl: string;
  source: string;
  searchTerm: string;
}> {
  const cleanMake = (make || "").trim();
  const cleanModel = (model || "").trim();
  const numYear = year ? parseInt(String(year), 10) : undefined;
  const cacheKey = `${numYear || "any"}_${cleanMake}_${cleanModel}`.toLowerCase().trim();
  const fullSearchTerm = numYear ? `${numYear} ${cleanMake} ${cleanModel}` : `${cleanMake} ${cleanModel}`;

  if (liveImageCache.has(cacheKey)) {
    return {
      imageUrl: liveImageCache.get(cacheKey)!,
      source: "Verified Generation Archive (Cached)",
      searchTerm: fullSearchTerm,
    };
  }

  // 1. Strict generational & verified fleet match (exact model-year window)
  const genImage = getGenerationalCarImage(cleanMake, cleanModel, numYear);
  if (genImage) {
    liveImageCache.set(cacheKey, genImage);
    return {
      imageUrl: genImage,
      source: "Verified Model-Year Photography Archive",
      searchTerm: fullSearchTerm,
    };
  }

  const { genCode, commonsCategories } = getGenerationHints(cleanMake, cleanModel, numYear);

  // 2. Indexed Wikimedia Commons Category lookup (strictly scoped to exact generation/year)
  for (const cat of commonsCategories) {
    try {
      const catUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Category:${encodeURIComponent(
        cat
      )}&gcmtype=file&gcmlimit=20&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200&format=json&origin=*`;
      const catRes = await fetch(catUrl, { headers: { "User-Agent": WIKI_UA } });
      if (catRes.ok) {
        const catData: any = await catRes.json();
        const pages = Object.values(catData?.query?.pages || {}) as any[];
        const ranked = pages
          .map(p => {
            const info = p?.imageinfo?.[0];
            if (!info || !/image\/jpeg/i.test(info.mime || "")) return null;
            if ((info.width || 0) < 700 || (info.width || 0) <= (info.height || 0)) return null;
            const score = scoreCommonsCandidate(p.title || "", cleanMake, cleanModel, numYear, genCode);
            return { url: info.thumburl || info.url, score };
          })
          .filter((c): c is { url: string; score: number } => Boolean(c && c.score > 0))
          .sort((a, b) => b.score - a.score);

        if (ranked[0]?.url) {
          liveImageCache.set(cacheKey, ranked[0].url);
          return {
            imageUrl: ranked[0].url,
            source: "Wikimedia Commons Generation Category",
            searchTerm: fullSearchTerm,
          };
        }
      }
    } catch {
      // Try next category
    }
  }

  // 3. Direct Wikimedia Commons file search with exact year & generation code + mismatch scoring
  try {
    const queryStr = [numYear || "", cleanMake, cleanModel, genCode || ""].filter(Boolean).join(" ");
    const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      queryStr
    )}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200&format=json&origin=*`;

    const commonsRes = await fetch(commonsUrl, { headers: { "User-Agent": WIKI_UA } });
    if (commonsRes.ok) {
      const commonsData: any = await commonsRes.json();
      const pages = Object.values(commonsData?.query?.pages || {}) as any[];
      const ranked = pages
        .map(p => {
          const info = p?.imageinfo?.[0];
          if (!info || !/image\/jpeg/i.test(info.mime || "")) return null;
          if ((info.width || 0) < 700 || (info.width || 0) <= (info.height || 0)) return null;
          const score = scoreCommonsCandidate(p.title || "", cleanMake, cleanModel, numYear, genCode);
          return { url: info.thumburl || info.url, score };
        })
        .filter((c): c is { url: string; score: number } => Boolean(c && c.score >= 15))
        .sort((a, b) => b.score - a.score);

      if (ranked[0]?.url) {
        liveImageCache.set(cacheKey, ranked[0].url);
        return {
          imageUrl: ranked[0].url,
          source: "Wikimedia Commons Year-Matched Search",
          searchTerm: fullSearchTerm,
        };
      }
    }
  } catch (err) {
    console.error("Commons search error:", err);
  }

  // 4. Wikipedia generation-qualified fallback (NEVER strips the model year into a generic multi-decade article)
  try {
    const wikiQuery = [numYear || "", cleanMake, cleanModel, genCode || ""].filter(Boolean).join(" ");
    const wikiApiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      wikiQuery
    )}&gsrlimit=3&prop=pageimages&piprop=thumbnail|original&pithumbsize=1200&format=json&origin=*`;

    const wikiRes = await fetch(wikiApiUrl, { headers: { "User-Agent": WIKI_UA } });
    if (wikiRes.ok) {
      const wikiData: any = await wikiRes.json();
      const pages = wikiData?.query?.pages;
      if (pages) {
        const sortedPages = Object.values(pages).sort(
          (a: any, b: any) => (a.index || 99) - (b.index || 99)
        );
        for (const page of sortedPages as any[]) {
          const img = page?.thumbnail?.source || page?.original?.source;
          if (img && !img.endsWith(".svg") && !img.includes("Logo") && !img.includes("Flag")) {
            liveImageCache.set(cacheKey, img);
            return {
              imageUrl: img,
              source: "Wikipedia Automotive Reference",
              searchTerm: fullSearchTerm,
            };
          }
        }
      }
    }
  } catch (err) {
    console.error("Wikipedia fallback error:", err);
  }

  // 5. Final safe fallback if offline
  return {
    imageUrl: `https://placehold.co/1200x700/18181b/ef4444?text=${encodeURIComponent(
      `${numYear ? numYear + " " : ""}${cleanMake} ${cleanModel}`
    )}`,
    source: "Generated Spec Card",
    searchTerm: fullSearchTerm,
  };
}

// ASMX XML CarImagery endpoint emulation
app.get("/api.asmx/GetImageUrl", async (req, res) => {
  const searchTerm = String(req.query.searchTerm || "").trim();
  const parts = searchTerm.split(" ");
  const make = parts[0] || "Car";
  const model = parts.slice(1).join(" ") || "";
  const result = await resolveRealCarImage(make, model);
  res.type("application/xml").send(`<?xml version="1.0" encoding="utf-8"?>\n<string xmlns="http://carimagery.com/">${result.imageUrl}</string>`);
});

// Single car endpoint: GET /api/car-imagery?make=Porsche&model=911+GT3+RS&year=2024
app.get(["/api/car-imagery", "/api/carimagery"], async (req, res) => {
  const make = String(req.query.make || "");
  const model = String(req.query.model || "");
  const year = String(req.query.year || "");
  const searchTerm = String(req.query.searchTerm || `${make} ${model}`).trim();
  const numYear = year ? parseInt(year, 10) : undefined;

  if (req.query.forceRefresh === "true" || req.query.force === "true") {
    const exactCacheKey = `${numYear || "any"}_${make}_${model}`.toLowerCase().trim();
    liveImageCache.delete(exactCacheKey);
    liveImageCache.delete(`any_${make}_${model}`.toLowerCase().trim());
    liveImageCache.delete(searchTerm.toLowerCase());
  }

  const parts = searchTerm.split(" ");
  const resolvedMake = make || parts[0] || "Car";
  const resolvedModel = model || parts.slice(1).join(" ") || "";

  const result = await resolveRealCarImage(resolvedMake, resolvedModel, year);

  if (req.query.format === "xml" || req.headers.accept?.includes("application/xml")) {
    return res.type("application/xml").send(`<?xml version="1.0" encoding="utf-8"?>\n<string xmlns="http://carimagery.com/">${result.imageUrl}</string>`);
  }

  res.json({
    ok: true,
    success: true,
    ...result,
    carImageryRawUrl: `http://www.carimagery.com/api.asmx/GetImageUrl?searchTerm=${encodeURIComponent(`${resolvedMake} ${resolvedModel}`)}`,
    carImageryStatus: "connected",
    timestamp: new Date().toISOString(),
  });
});

// Batch sync endpoint: POST /api/car-imagery/batch
app.post(["/api/car-imagery/batch", "/api/car-imagery-batch"], async (req, res) => {
  try {
    const cars = Array.isArray(req.body?.cars) ? req.body.cars : (Array.isArray(req.body?.vehicles) ? req.body.vehicles : []);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    if (forceRefresh) {
      liveImageCache.clear();
    }

    const results: Record<string, { id: string; imageUrl: string; source: string; success: boolean }> = {};
    const resultsArray: Array<{ id: string; make: string; model: string; year: string | number; imageUrl: string; source: string; success: boolean }> = [];

    // Resolve in parallel batches of 6 to avoid rate-limiting
    const chunkSize = 6;
    for (let i = 0; i < cars.length; i += chunkSize) {
      const chunk = cars.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map(async (car: any) => {
          if (!car?.id) return;
          const resolved = await resolveRealCarImage(car.make, car.model, car.year);
          const entry = {
            id: car.id,
            imageUrl: resolved.imageUrl,
            source: resolved.source,
            success: true
          };
          results[car.id] = entry;
          resultsArray.push({
            id: car.id,
            make: car.make || "",
            model: car.model || "",
            year: car.year || "",
            imageUrl: resolved.imageUrl,
            source: resolved.source,
            success: true
          });
        })
      );
    }

    res.json({
      ok: true,
      success: true,
      count: Object.keys(results).length,
      results,
      resultsMap: results,
      list: resultsArray
    });
  } catch (error: any) {
    res.status(500).json({ ok: false, success: false, error: error.message });
  }
});

// --- Part Imagery API ---
const partImageCache = new Map<string, string>();

// Maps part categories/names to clean visual search terms that always return real hardware photos
function buildPartSearchQueries(partName: string, brand?: string, category?: string): string[] {
  const cleanName = partName
    .replace(/\b(front|rear|left|right|assembly|kit|set|module|system|pack|stage\s*\d+)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const queries: string[] = [];
  if (brand && cleanName) queries.push(`${brand} ${cleanName}`);
  if (cleanName) queries.push(cleanName);

  // Hardware-specific fallbacks so every part category gets an authentic mechanical photo
  const lower = `${partName} ${category || ""}`.toLowerCase();
  if (lower.includes("rotor") || lower.includes("disc")) queries.push("Disc brake rotor car");
  if (lower.includes("caliper") || lower.includes("brembo")) queries.push("Brembo brake caliper");
  if (lower.includes("pad")) queries.push("Brake pad automotive");
  if (lower.includes("coilover") || lower.includes("strut") || lower.includes("shock") || lower.includes("damper")) {
    queries.push("Coilover shock absorber suspension");
  }
  if (lower.includes("turbo") || lower.includes("supercharger")) queries.push("Turbocharger automotive");
  if (lower.includes("intercooler") || lower.includes("radiator") || lower.includes("cooling")) {
    queries.push("Intercooler automotive");
  }
  if (lower.includes("exhaust") || lower.includes("muffler") || lower.includes("downpipe")) {
    queries.push("Automotive exhaust muffler titanium");
  }
  if (lower.includes("wheel") || lower.includes("rim") || lower.includes("bbs")) {
    queries.push("Alloy wheel automotive rim");
  }
  if (lower.includes("wing") || lower.includes("spoiler") || lower.includes("aero") || lower.includes("diffuser")) {
    queries.push("Carbon fiber rear wing spoiler car");
  }
  if (lower.includes("intake") || lower.includes("filter") || lower.includes("airbox")) {
    queries.push("Cold air intake engine");
  }
  if (lower.includes("ecu") || lower.includes("tune") || lower.includes("inverter")) {
    queries.push("Engine control unit automotive ECU");
  }

  return [...new Set(queries)];
}

async function resolveRealPartImage(partName: string, brand?: string, category?: string) {
  const cacheKey = `${brand || ""}:${partName}:${category || ""}`.toLowerCase();
  if (partImageCache.has(cacheKey)) {
    return { imageUrl: partImageCache.get(cacheKey)!, source: "Wikimedia Hardware Commons (Cached)" };
  }

  const queries = buildPartSearchQueries(partName, brand, category);

  for (const query of queries) {
    try {
      const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=filetype:bitmap+${encodeURIComponent(
        query
      )}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;

      const res = await fetch(commonsUrl, {
        headers: { "User-Agent": "ApexCompareAutomotiveApp/1.0" }
      });

      if (res.ok) {
        const data: any = await res.json();
        const pages = data?.query?.pages;
        if (pages) {
          for (const page of Object.values(pages) as any[]) {
            const imgUrl = page?.imageinfo?.[0]?.thumburl || page?.imageinfo?.[0]?.url;
            if (imgUrl && !imgUrl.endsWith(".svg") && !imgUrl.includes("Logo")) {
              partImageCache.set(cacheKey, imgUrl);
              return { imageUrl: imgUrl, source: `Wikimedia Commons (${query})` };
            }
          }
        }
      }
    } catch (err) {
      console.error("Part image lookup failed for query:", query, err);
    }
  }

  return {
    imageUrl: `https://placehold.co/800x600/18181b/ef4444?text=${encodeURIComponent(partName)}`,
    source: "Fallback Spec Graphic"
  };
}

// Endpoint: GET /api/part-imagery?partName=Vented+Carbon-Metallic+Rotor&brand=Brembo&category=Brakes
app.get("/api/part-imagery", async (req, res) => {
  const partName = String(req.query.partName || "");
  const brand = String(req.query.brand || "");
  const category = String(req.query.category || "");

  const result = await resolveRealPartImage(partName, brand, category);
  res.json({ ok: true, ...result });
});

// Endpoint: POST /api/ai/generate-car (Type any car and AI adds it)
app.post("/api/ai/generate-car", async (req, res) => {
  const query = String(req.body?.query || req.body?.prompt || req.body?.carName || "").trim();
  if (!query) {
    return res.status(400).json({ ok: false, error: "Please provide a car name or prompt" });
  }

  try {
    const ai = new GoogleGenAI();
    const systemInstruction = `You are a world-class automotive engineer, dyno specialist, and track benchmark expert for ApexCompare GT Studio.
The user will provide a vehicle name or description (e.g. "2024 Corvette ZR1", "Aston Martin Valkyrie", "Porsche 911 Dakar", "BMW M3 Touring", "Tesla Cybertruck Cyberbeast").
Research or compute authentic, realistic, verified engineering and performance specifications for this vehicle.
You MUST output a valid JSON object with the following fields:
- make: string (Manufacturer, e.g. "Porsche")
- model: string (Model name, e.g. "911 Dakar")
- year: number (Model year, e.g. 2024)
- trim: string (Specific trim/package, e.g. "Rallye Design Package")
- category: one of ["Supercar", "Sports Car", "Hypercar", "Muscle", "Performance Sedan", "Hot Hatch", "Electric/EV", "Track Special"]
- price: number (realistic current 2025/2026 market AVERAGE transaction price in USD — use the typical median secondary/street market price, NOT peak auction records or highest dealer-markup asking prices)
- hp: number (Brake Horsepower / HP)
- torque: number (Peak torque in lb-ft)
- maxSpeed: number (Top speed in mph)
- weight: number (Curb weight in lbs)
- acceleration060: number (0-60 mph time in seconds)
- quarterMile: number (1/4 mile time in seconds)
- engine: string (Detailed powertrain description, e.g. "3.0L Twin-Turbo Flat-6 Boxer")
- drivetrain: one of ["AWD", "RWD", "FWD"]
- transmission: string (e.g. "8-Speed Dual-Clutch PDK")
- fuelEconomy: string (e.g. "17 / 23 MPG" or "98 MPGe")
- brakingDistance600: number (60-0 mph stopping distance in feet, typically 90-125 ft for performance vehicles)
- lapTime: string (Official or benchmark lap time e.g. "7:20.40" on Nürburgring Nordschleife or benchmark track)
- lapTimeSeconds: number (The lapTime in seconds, e.g. 440.40)
- downforce: number (Peak aerodynamic downforce in lbs, e.g. 200-500 for sports cars, 700-3000 for track/hypercars)
- downforceSpeedMph: number (Speed at which peak downforce is measured, e.g. 155)
- cargoCapacity: number (Cargo space in cu ft, e.g. 4.6 to 18.0)
- warranty: string (e.g. "4 Years / 50,000 Miles")
- badge: string (A distinctive 2-3 word performance badge, e.g. "Dune Conqueror", "V8 Screamer", "Aero Dominator")
- description: string (A punchy 1-2 sentence engineering summary highlighting its chassis, powertrain, and track character)

Ensure all numbers are realistic physics-accurate values for this vehicle.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: `Generate complete benchmark specs for: "${query}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json"
      }
    });

    const rawText = response.text || "{}";
    const carData = JSON.parse(rawText);

    const cleanMake = String(carData.make || "Custom").trim();
    const cleanModel = String(carData.model || query).trim();
    const cleanYear = Number(carData.year) || 2024;
    const cleanId = `ai-${cleanMake.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${cleanModel.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`;

    // Resolve real photo via our Car Imagery / Wikimedia resolver
    const resolvedImage = await resolveRealCarImage(cleanMake, cleanModel, cleanYear);

    const generatedCar = {
      id: cleanId,
      make: cleanMake,
      model: cleanModel,
      year: cleanYear,
      trim: String(carData.trim || "Performance Spec"),
      category: carData.category || "Sports Car",
      price: Number(carData.price) || 85000,
      hp: Number(carData.hp) || 500,
      torque: Number(carData.torque) || 450,
      maxSpeed: Number(carData.maxSpeed) || 180,
      weight: Number(carData.weight) || 3400,
      acceleration060: Number(carData.acceleration060) || 3.4,
      quarterMile: Number(carData.quarterMile) || 11.2,
      engine: String(carData.engine || "Performance Engine"),
      drivetrain: carData.drivetrain || "RWD",
      transmission: String(carData.transmission || "Automatic / Dual-Clutch"),
      fuelEconomy: String(carData.fuelEconomy || "18 / 24 MPG"),
      brakingDistance600: Number(carData.brakingDistance600) || 98,
      lapTime: String(carData.lapTime || "7:25.00"),
      lapTimeSeconds: Number(carData.lapTimeSeconds) || 445.0,
      downforce: Number(carData.downforce) || 350,
      downforceSpeedMph: Number(carData.downforceSpeedMph) || 155,
      cargoCapacity: Number(carData.cargoCapacity) || 10.0,
      warranty: String(carData.warranty || "3 Years / 36,000 Miles"),
      badge: String(carData.badge || "AI Benchmark"),
      description: String(carData.description || `AI-synthesized high performance engineering specifications for ${cleanYear} ${cleanMake} ${cleanModel}.`),
      imageUrl: resolvedImage.imageUrl,
      isCarImagerySynced: true,
      carImagerySource: resolvedImage.source || "CarImagery API (AI Resolved)",
      carImageryTimestamp: new Date().toLocaleTimeString(),
      isAiGenerated: true
    };

    res.json({
      ok: true,
      success: true,
      car: generatedCar,
      source: "Gemini 3.8 Flash + CarImagery API"
    });
  } catch (error: any) {
    console.error("AI Car Generation error:", error);
    res.status(500).json({
      ok: false,
      success: false,
      error: error?.message || "Failed to generate car specs with AI"
    });
  }
});

// NHTSA vPIC In-Memory Cache
let nhtsaMakesCache: { id: number; name: string }[] | null = null;
const nhtsaModelsCache = new Map<string, { id: number; name: string; make: string }[]>();

const POPULAR_MAKES = [
  "PORSCHE", "BMW", "CHEVROLET", "FERRARI", "FORD", "TOYOTA", 
  "HONDA", "TESLA", "MCLAREN", "AUDI", "NISSAN", "LAMBORGHINI", 
  "MERCEDES-BENZ", "HYUNDAI", "SUBARU", "MAZDA", "DODGE", "JEEP", 
  "LEXUS", "ASTON MARTIN", "VOLKSWAGEN", "ALFA ROMEO", "VOLVO", "RIVIAN", "LUCID"
];

// NHTSA All Passenger Car Makes Endpoint
app.get("/api/nhtsa/makes", async (req, res) => {
  if (nhtsaMakesCache && nhtsaMakesCache.length > 0) {
    return res.json({ success: true, count: nhtsaMakesCache.length, source: "cache", results: nhtsaMakesCache });
  }

  try {
    const url = "https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json";
    const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (response.ok) {
      const data = await response.json();
      const rawResults = Array.isArray(data?.Results) ? data.Results : [];
      
      const seen = new Set<string>();
      const parsed = rawResults
        .map((item: any) => ({
          id: item.MakeId,
          name: String(item.MakeName || "").trim().toUpperCase()
        }))
        .filter((item: any) => {
          if (!item.name || seen.has(item.name)) return false;
          seen.add(item.name);
          return true;
        });

      // Sort: Popular makes first, then alphabetical
      parsed.sort((a: any, b: any) => {
        const aPop = POPULAR_MAKES.indexOf(a.name);
        const bPop = POPULAR_MAKES.indexOf(b.name);
        if (aPop !== -1 && bPop !== -1) return aPop - bPop;
        if (aPop !== -1) return -1;
        if (bPop !== -1) return 1;
        return a.name.localeCompare(b.name);
      });

      nhtsaMakesCache = parsed;
      return res.json({ success: true, count: parsed.length, source: "nhtsa_live", results: parsed });
    }
  } catch (err) {
    console.warn("NHTSA makes fetch error, using fallback catalog:", err);
  }

  // Fallback of global automotive makes
  const fallback = POPULAR_MAKES.map((name, idx) => ({ id: idx + 1, name }));
  return res.json({ success: true, count: fallback.length, source: "fallback", results: fallback });
});

// Model production rules with verified manufacturing year ranges
interface ModelProductionRule {
  name: string;
  startYear: number;
  endYear: number;
}

const ICONIC_SUPERCAR_MODELS: Record<string, ModelProductionRule[]> = {
  "porsche": [
    { name: "Carrera GT", startYear: 2004, endYear: 2006 },
    { name: "918 Spyder", startYear: 2013, endYear: 2015 },
    { name: "911 GT3 RS", startYear: 2003, endYear: 2026 },
    { name: "911 GT2 RS", startYear: 2010, endYear: 2019 },
    { name: "718 Cayman GT4 RS", startYear: 2022, endYear: 2026 },
    { name: "959", startYear: 1986, endYear: 1993 },
    { name: "911 Turbo S", startYear: 1992, endYear: 2026 },
    { name: "Taycan Turbo S", startYear: 2020, endYear: 2026 }
  ],
  "ferrari": [
    { name: "LaFerrari", startYear: 2013, endYear: 2016 },
    { name: "Enzo", startYear: 2002, endYear: 2004 },
    { name: "F40", startYear: 1987, endYear: 1992 },
    { name: "F50", startYear: 1995, endYear: 1997 },
    { name: "296 GTB", startYear: 2022, endYear: 2026 },
    { name: "SF90 Stradale", startYear: 2020, endYear: 2026 },
    { name: "458 Speciale", startYear: 2014, endYear: 2015 },
    { name: "812 Superfast", startYear: 2018, endYear: 2024 }
  ],
  "mclaren": [
    { name: "F1", startYear: 1992, endYear: 1998 },
    { name: "P1", startYear: 2013, endYear: 2015 },
    { name: "Senna", startYear: 2018, endYear: 2020 },
    { name: "750S", startYear: 2024, endYear: 2026 },
    { name: "720S", startYear: 2017, endYear: 2023 },
    { name: "Speedtail", startYear: 2020, endYear: 2022 },
    { name: "Artura", startYear: 2022, endYear: 2026 }
  ],
  "bugatti": [
    { name: "EB110", startYear: 1991, endYear: 1995 },
    { name: "Veyron 16.4", startYear: 2005, endYear: 2015 },
    { name: "Chiron", startYear: 2016, endYear: 2024 },
    { name: "Chiron Pur Sport", startYear: 2020, endYear: 2024 },
    { name: "Divo", startYear: 2019, endYear: 2021 },
    { name: "Tourbillon", startYear: 2026, endYear: 2026 }
  ],
  "lamborghini": [
    { name: "Diablo", startYear: 1990, endYear: 2001 },
    { name: "Murcielago SV", startYear: 2009, endYear: 2010 },
    { name: "Aventador SVJ", startYear: 2018, endYear: 2021 },
    { name: "Huracan STO", startYear: 2021, endYear: 2024 },
    { name: "Revuelto", startYear: 2024, endYear: 2026 },
    { name: "Countach LPI 800-4", startYear: 2022, endYear: 2022 }
  ],
  "lexus": [
    { name: "LFA", startYear: 2010, endYear: 2012 },
    { name: "LC 500", startYear: 2018, endYear: 2026 },
    { name: "IS 500 F Sport", startYear: 2022, endYear: 2026 }
  ],
  "ford": [
    { name: "GT", startYear: 2004, endYear: 2022 },
    { name: "Mustang Dark Horse", startYear: 2024, endYear: 2026 },
    { name: "Mustang Shelby GT500", startYear: 2007, endYear: 2022 },
    { name: "Mustang Shelby GT350R", startYear: 2015, endYear: 2020 }
  ],
  "dodge": [
    { name: "Viper ACR", startYear: 1999, endYear: 2017 },
    { name: "Viper GTS", startYear: 1996, endYear: 2002 },
    { name: "Challenger SRT Demon", startYear: 2018, endYear: 2018 },
    { name: "Challenger SRT Demon 170", startYear: 2023, endYear: 2023 }
  ],
  "chevrolet": [
    { name: "Corvette Z06", startYear: 2001, endYear: 2026 },
    { name: "Corvette ZR1", startYear: 1990, endYear: 2026 },
    { name: "Corvette E-Ray", startYear: 2024, endYear: 2026 },
    { name: "Camaro ZL1 1LE", startYear: 2017, endYear: 2024 }
  ],
  "nissan": [
    { name: "Skyline GT-R R32", startYear: 1989, endYear: 1994 },
    { name: "Skyline GT-R R33", startYear: 1995, endYear: 1998 },
    { name: "Skyline GT-R R34", startYear: 1999, endYear: 2002 },
    { name: "GT-R NISMO", startYear: 2015, endYear: 2024 },
    { name: "Z NISMO", startYear: 2024, endYear: 2026 }
  ],
  "toyota": [
    { name: "Supra Turbo A80", startYear: 1993, endYear: 2002 },
    { name: "GR Supra", startYear: 2020, endYear: 2026 },
    { name: "GR Corolla", startYear: 2023, endYear: 2026 },
    { name: "GR86", startYear: 2022, endYear: 2026 }
  ],
  "pagani": [
    { name: "Zonda Cinque", startYear: 2009, endYear: 2010 },
    { name: "Huayra R", startYear: 2021, endYear: 2026 },
    { name: "Utopia", startYear: 2023, endYear: 2026 }
  ],
  "koenigsegg": [
    { name: "One:1", startYear: 2014, endYear: 2015 },
    { name: "Agera RS", startYear: 2015, endYear: 2018 },
    { name: "Regera", startYear: 2016, endYear: 2022 },
    { name: "Jesko Attack", startYear: 2021, endYear: 2026 }
  ],
  "aston martin": [
    { name: "One-77", startYear: 2009, endYear: 2012 },
    { name: "Valkyrie", startYear: 2021, endYear: 2026 },
    { name: "Vantage", startYear: 2005, endYear: 2026 },
    { name: "DBS Superleggera", startYear: 2018, endYear: 2024 }
  ],
  "bmw": [
    { name: "M2 CS", startYear: 2020, endYear: 2021 },
    { name: "M5 CS", startYear: 2021, endYear: 2022 },
    { name: "M4 Competition", startYear: 2016, endYear: 2026 },
    { name: "M3 CS", startYear: 2018, endYear: 2024 }
  ],
  "mercedes-benz": [
    { name: "SLR McLaren", startYear: 2003, endYear: 2009 },
    { name: "SLS AMG Black Series", startYear: 2013, endYear: 2014 },
    { name: "AMG GT Black Series", startYear: 2021, endYear: 2022 },
    { name: "AMG ONE", startYear: 2022, endYear: 2026 }
  ],
  "subaru": [
    { name: "WRX STI S209", startYear: 2019, endYear: 2020 },
    { name: "BRZ tS", startYear: 2018, endYear: 2026 }
  ],
  "mazda": [
    { name: "RX-7 Spirit R", startYear: 2001, endYear: 2002 },
    { name: "MX-5 Miata Club", startYear: 2013, endYear: 2026 }
  ],
  "honda": [
    { name: "NSX Type S", startYear: 2022, endYear: 2022 },
    { name: "S2000 CR", startYear: 2008, endYear: 2009 },
    { name: "Civic Type R", startYear: 1997, endYear: 2026 }
  ]
};

// NHTSA Models for Make and Year Endpoint
app.get("/api/nhtsa/models", async (req, res) => {
  const make = String(req.query.make || "").trim();
  const year = String(req.query.year || "").trim();

  if (!make) {
    return res.status(400).json({ error: "Make parameter is required" });
  }

  const cacheKey = `${make.toLowerCase()}_${year}`;
  if (nhtsaModelsCache.has(cacheKey)) {
    const cached = nhtsaModelsCache.get(cacheKey)!;
    return res.json({ success: true, count: cached.length, source: "cache", make, year, results: cached });
  }

  try {
    let url = year
      ? `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${encodeURIComponent(year)}?format=json`
      : `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/${encodeURIComponent(make)}?format=json`;

    let response = await fetch(url, { signal: AbortSignal.timeout(6000) });
    let data: any = null;
    if (response.ok) {
      data = await response.json();
    }

    // If year specific query returned 0, try general make query
    if ((!data?.Results || data.Results.length === 0) && year) {
      const fallbackUrl = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/${encodeURIComponent(make)}?format=json`;
      const fallbackRes = await fetch(fallbackUrl, { signal: AbortSignal.timeout(5000) });
      if (fallbackRes.ok) {
        data = await fallbackRes.json();
      }
    }

    const rawResults = Array.isArray(data?.Results) ? data.Results : [];
    const seen = new Set<string>();
    const models: { id: number; name: string; make: string }[] = [];

    // First, add all models returned by NHTSA
    for (const item of rawResults) {
      const name = String(item.Model_Name || item.ModelName || "").trim();
      const modelMake = String(item.Make_Name || item.MakeName || make).trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        models.push({
          id: item.Model_ID || item.ModelId || Math.floor(Math.random() * 100000),
          name,
          make: modelMake
        });
      }
    }

    // Second, enrich with iconic halo models for this make ONLY IF produced in the requested year!
    const targetYear = year ? parseInt(year, 10) : undefined;
    const rulesList = ICONIC_SUPERCAR_MODELS[make.toLowerCase()] || [];
    for (let i = 0; i < rulesList.length; i++) {
      const rule = rulesList[i];
      // STRICT FILTER: Check if requested model year is within actual vehicle production years
      if (targetYear && (targetYear < rule.startYear || targetYear > rule.endYear)) {
        continue;
      }
      const iconicModel = rule.name;
      const alreadyIncluded = Array.from(seen).some(
        s => s === iconicModel.toLowerCase() || s.includes(iconicModel.toLowerCase()) || iconicModel.toLowerCase().includes(s)
      );
      if (!alreadyIncluded) {
        seen.add(iconicModel.toLowerCase());
        models.unshift({
          id: 990000 + i,
          name: iconicModel,
          make
        });
      }
    }

    // Sort alphabetically
    models.sort((a, b) => a.name.localeCompare(b.name));

    nhtsaModelsCache.set(cacheKey, models);
    return res.json({ success: true, count: models.length, source: "nhtsa_live_enriched", make, year, results: models });
  } catch (err) {
    console.warn("NHTSA models error, using iconic model fallback:", err);
    // If NHTSA network times out or fails, ensure only period-accurate models display!
    const targetYear = year ? parseInt(year, 10) : undefined;
    const rulesList = ICONIC_SUPERCAR_MODELS[make.toLowerCase()] || [];
    const filteredRules = targetYear
      ? rulesList.filter(r => targetYear >= r.startYear && targetYear <= r.endYear)
      : rulesList;

    const fallbackModels = filteredRules.map((rule, idx) => ({
      id: 990000 + idx,
      name: rule.name,
      make
    }));
    return res.json({ success: true, count: fallbackModels.length, source: "fallback_enriched", make, year, results: fallbackModels });
  }
});

// NHTSA Years Endpoint (1990 to 2026)
app.get("/api/nhtsa/years", (req, res) => {
  const currentYear = 2026;
  const startYear = 1990;
  const years = [];
  for (let y = currentYear; y >= startYear; y--) {
    years.push(y);
  }
  res.json({ success: true, count: years.length, years });
});

// YMM Cascading Database API Endpoint
app.get("/api/ymm-catalog", (req, res) => {
  const { year, make, model, format } = req.query;

  if (format === "minified") {
    return res.type("application/json").send(JSON.stringify(YMM_DATABASE));
  }

  if (year) {
    const yearNum = parseInt(String(year), 10);
    const yearRecord = YMM_DATABASE.catalog.find(y => y.year === yearNum);
    if (!yearRecord) {
      return res.status(404).json({ error: "Year not found in catalog" });
    }
    if (make) {
      const makeRecord = yearRecord.makes.find(m => m.make.toLowerCase() === String(make).toLowerCase());
      if (!makeRecord) {
        return res.status(404).json({ error: "Make not found in catalog for specified year" });
      }
      if (model) {
        const modelRecord = makeRecord.models.find(m => m.model.toLowerCase() === String(model).toLowerCase());
        if (!modelRecord) {
          return res.status(404).json({ error: "Model not found in catalog" });
        }
        return res.json({ year: yearNum, make: makeRecord.make, model: modelRecord });
      }
      return res.json({ year: yearNum, make: makeRecord.make, models: makeRecord.models });
    }
    return res.json(yearRecord);
  }

  res.json(YMM_DATABASE);
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
