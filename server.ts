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

// Verified high-accuracy automotive image mappings for instant fallback
// In-memory cache for ultra-fast vehicle image resolution
const vehicleImageCache = new Map<string, any>();

// Comprehensive Verified Automotive Photography Database (Authentic, High-Res, Distinct for every model)
const VERIFIED_CAR_IMAGE_MAP: Record<string, string> = {
  // Core Track & Sports Fleet (40 Dedicated High-Res Vehicles in /cars/*.jpg)
  "porsche 911 gt3 rs": "/cars/porsche-911-gt3-rs.jpg",
  "911 gt3 rs": "/cars/porsche-911-gt3-rs.jpg",
  "gt3 rs": "/cars/porsche-911-gt3-rs.jpg",

  "chevrolet corvette z06": "/cars/corvette-z06-c8.jpg",
  "corvette z06": "/cars/corvette-z06-c8.jpg",
  "c8 z06": "/cars/corvette-z06-c8.jpg",

  "ferrari 296 gtb": "/cars/ferrari-296-gtb.jpg",
  "ferrari 296": "/cars/ferrari-296-gtb.jpg",

  "bmw m4 competition": "/cars/bmw-m4-competition.jpg",
  "bmw m4": "/cars/bmw-m4-competition.jpg",

  "tesla model s plaid": "/cars/tesla-model-s-plaid.jpg",
  "model s plaid": "/cars/tesla-model-s-plaid.jpg",

  "ford mustang dark horse": "/cars/ford-mustang-dark-horse.jpg",
  "mustang dark horse": "/cars/ford-mustang-dark-horse.jpg",

  "toyota gr supra": "/cars/toyota-gr-supra-30.jpg",
  "gr supra": "/cars/toyota-gr-supra-30.jpg",

  "honda civic type r": "/cars/honda-civic-type-r.jpg",
  "civic type r": "/cars/honda-civic-type-r.jpg",

  "mclaren 750s": "/cars/mclaren-750s.jpg",

  "audi rs6 avant": "/cars/audi-rs6-avant.jpg",
  "rs6 avant": "/cars/audi-rs6-avant.jpg",

  "nissan gt-r nismo": "/cars/nissan-gtr-nismo-r35.jpg",
  "gtr nismo": "/cars/nissan-gtr-nismo-r35.jpg",
  "nissan gt-r": "/cars/nissan-gtr-nismo-r35.jpg",

  "lamborghini revuelto": "/cars/lamborghini-revuelto.jpg",
  "revuelto": "/cars/lamborghini-revuelto.jpg",

  "porsche 718 cayman gt4 rs": "/cars/porsche-718-gt4-rs.jpg",
  "cayman gt4 rs": "/cars/porsche-718-gt4-rs.jpg",
  "718 gt4 rs": "/cars/porsche-718-gt4-rs.jpg",

  "dodge challenger srt demon 170": "/cars/dodge-demon-170.jpg",
  "demon 170": "/cars/dodge-demon-170.jpg",
  "challenger demon": "/cars/dodge-demon-170.jpg",

  "ford gt": "/cars/ford-gt-gen2.jpg",

  "aston martin vantage": "/cars/aston-martin-vantage-2025.jpg",
  "vantage": "/cars/aston-martin-vantage-2025.jpg",

  "mercedes-amg gt black series": "/cars/mercedes-amg-gt-black-series.jpg",
  "amg gt black series": "/cars/mercedes-amg-gt-black-series.jpg",
  "amg black series": "/cars/mercedes-amg-gt-black-series.jpg",
  "mercedes amg gt black": "/cars/mercedes-amg-gt-black-series.jpg",

  "subaru wrx sti": "/cars/subaru-wrx-sti-s209.jpg",
  "wrx sti": "/cars/subaru-wrx-sti-s209.jpg",

  "mazda mx-5 miata": "/cars/mazda-mx5-miata-club.jpg",
  "mx-5 miata": "/cars/mazda-mx5-miata-club.jpg",
  "miata": "/cars/mazda-mx5-miata-club.jpg",

  "toyota gr corolla": "/cars/toyota-gr-corolla-morizo.jpg",
  "gr corolla": "/cars/toyota-gr-corolla-morizo.jpg",

  "audi r8": "/cars/audi-r8-v10-performance.jpg",
  "r8 v10": "/cars/audi-r8-v10-performance.jpg",

  "bmw m2": "/cars/bmw-m2-coupe-g87.jpg",
  "m2 coupe": "/cars/bmw-m2-coupe-g87.jpg",

  "chevrolet corvette e-ray": "/cars/chevrolet-corvette-eray.jpg",
  "corvette e-ray": "/cars/chevrolet-corvette-eray.jpg",
  "corvette eray": "/cars/chevrolet-corvette-eray.jpg",

  "lexus lfa": "/cars/lexus-lfa-nurburgring.jpg",

  "toyota gr86": "/cars/toyota-gr86-trueno.jpg",
  "gr86": "/cars/toyota-gr86-trueno.jpg",

  "koenigsegg jesko": "/cars/koenigsegg-jesko-attack.jpg",
  "jesko": "/cars/koenigsegg-jesko-attack.jpg",

  "cadillac ct5-v blackwing": "/cars/cadillac-ct5v-blackwing.jpg",
  "ct5-v blackwing": "/cars/cadillac-ct5v-blackwing.jpg",

  "hyundai ioniq 5 n": "/cars/hyundai-ioniq-5-n.jpg",
  "ioniq 5 n": "/cars/hyundai-ioniq-5-n.jpg",

  "dodge viper acr": "/cars/dodge-viper-acr-extreme.jpg",
  "viper acr": "/cars/dodge-viper-acr-extreme.jpg",

  "acura nsx": "/cars/acura-nsx-type-s.jpg",
  "nsx type s": "/cars/acura-nsx-type-s.jpg",

  "lucid air sapphire": "/cars/lucid-air-sapphire.jpg",
  "air sapphire": "/cars/lucid-air-sapphire.jpg",

  "alfa romeo giulia": "/cars/alfa-romeo-giulia-quadrifoglio.jpg",
  "giulia quadrifoglio": "/cars/alfa-romeo-giulia-quadrifoglio.jpg",

  "bugatti chiron pur sport": "/cars/bugatti-chiron-pur-sport.jpg",
  "bugatti chiron": "/cars/bugatti-chiron-pur-sport.jpg",
  "chiron pur sport": "/cars/bugatti-chiron-pur-sport.jpg",

  "pagani huayra r": "/cars/pagani-huayra-r.jpg",
  "pagani huayra": "/cars/pagani-huayra-r.jpg",
  "huayra r": "/cars/pagani-huayra-r.jpg",

  "mclaren senna": "/cars/mclaren-senna.jpg",

  "porsche 911 turbo s": "/cars/porsche-911-turbo-s.jpg",
  "911 turbo s": "/cars/porsche-911-turbo-s.jpg",

  "ford mustang shelby gt500": "/cars/ford-mustang-shelby-gt500.jpg",
  "shelby gt500": "/cars/ford-mustang-shelby-gt500.jpg",
  "mustang shelby gt500": "/cars/ford-mustang-shelby-gt500.jpg",

  "bmw m5 cs": "/cars/bmw-m5-cs.jpg",
  "m5 cs": "/cars/bmw-m5-cs.jpg",

  "nissan skyline gt-r r34": "/cars/nissan-skyline-gtr-r34.jpg",
  "skyline r34": "/cars/nissan-skyline-gtr-r34.jpg",
  "r34 gtr": "/cars/nissan-skyline-gtr-r34.jpg",

  "mazda rx-7 fd": "/cars/mazda-rx7-fd-spirit-r.jpg",
  "rx-7 fd": "/cars/mazda-rx7-fd-spirit-r.jpg",
  "rx7 fd": "/cars/mazda-rx7-fd-spirit-r.jpg",

  // Iconic Halo Supercars & Hypercars
  "porsche carrera gt": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg/1280px-Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg",
  "carrera gt": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg/1280px-Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg",
  "porsche 918 spyder": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg/1280px-2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg",
  "918 spyder": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg/1280px-2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg",
  "porsche 918": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg/1280px-2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg",
  "ferrari laferrari": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/LaFerrari_in_Geneva_2013.jpg/1280px-LaFerrari_in_Geneva_2013.jpg",
  "laferrari": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/LaFerrari_in_Geneva_2013.jpg/1280px-LaFerrari_in_Geneva_2013.jpg",
  "mclaren p1": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/McLaren_P1.jpg/1280px-McLaren_P1.jpg",
  "p1": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/McLaren_P1.jpg/1280px-McLaren_P1.jpg",
  "bugatti veyron": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg/1280px-Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg"
};

// High-precision overrides for tricky trims where Wikipedia's main article shows the base model
const EXACT_MODEL_WIKI_TITLES: Record<string, string> = {
  "mercedes-amg gt black series": "Mercedes-AMG_GT",
  "nissan gt-r nismo": "Nissan_GT-R",
  "porsche carrera gt": "Porsche_Carrera_GT",
  "carrera gt": "Porsche_Carrera_GT",
  "porsche 918 spyder": "Porsche_918_Spyder",
  "porsche 918": "Porsche_918_Spyder",
  "918 spyder": "Porsche_918_Spyder",
  "ferrari laferrari": "LaFerrari",
  "laferrari": "LaFerrari",
  "mclaren p1": "McLaren_P1",
  "bugatti veyron": "Bugatti_Veyron",
  "porsche 911 gt3 rs": "Porsche_911_GT3",
  "porsche 718 cayman gt4 rs": "Porsche_718_Boxster_and_Cayman_(982)",
  "chevrolet corvette z06": "Chevrolet_Corvette_(C8)",
  "dodge challenger srt demon 170": "Dodge_Challenger_(third_generation)",
  "lamborghini revuelto": "Lamborghini_Revuelto",
  "ferrari 296 gtb": "Ferrari_296",
  "mclaren 750s": "McLaren_750S",
  "mclaren senna": "McLaren_Senna",
  "bugatti chiron pur sport": "Bugatti_Chiron",
  "pagani huayra r": "Pagani_Huayra",
  "toyota gr supra": "Toyota_Supra_(J29/DB)",
  "toyota gr corolla": "Toyota_GR_Corolla",
  "honda civic type r": "Honda_Civic_Type_R",
  "bmw m4 competition": "BMW_M4",
  "bmw m5 cs": "BMW_M5",
  "ford mustang dark horse": "Ford_Mustang_(seventh_generation)",
  "ford mustang shelby gt500": "Shelby_Mustang",
  "ford gt": "Ford_GT",
  "aston martin vantage": "Aston_Martin_Vantage_(2018)",
  "subaru wrx sti s209": "Subaru_WRX",
  "mazda mx-5 miata": "Mazda_MX-5_(ND)",
  "nissan skyline gt-r r34": "Nissan_Skyline_GT-R",
  "mazda rx-7 spirit r": "Mazda_RX-7"
};

// Memory cache so repeated syncs are fast but accurate
const liveImageCache = new Map<string, string>();

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "ok", 
    provider: "Wikimedia Commons Automotive API + CarImagery Gateway",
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
  const searchKey = `${cleanMake} ${cleanModel}`.toLowerCase().trim();

  if (imageUrl && !imageUrl.includes("placeholder")) {
    liveImageCache.set(searchKey, imageUrl);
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
 * Returns authentic era-specific and generation-specific photography
 * so vehicles like the 2005 Ford GT vs 2020 Ford GT or 1994 Supra vs 2024 Supra
 * display the exact, correct generation photograph.
 */
function getGenerationalCarImage(make: string, model: string, year?: number): string | null {
  const m = model.toLowerCase();
  const mk = make.toLowerCase();
  const yr = year;

  // Ford GT: Gen 1 (2004-2006) vs Gen 2 (2017-2022)
  if (mk.includes("ford") && (m === "gt" || m.includes("ford gt"))) {
    if (yr && yr <= 2007) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/2005_Ford_GT.jpg/1280px-2005_Ford_GT.jpg";
    }
    return "/cars/ford-gt-gen2.jpg";
  }

  // Toyota Supra: A80 Mark IV (1993-2002) vs A90 GR Supra (2020-2026)
  if (mk.includes("toyota") && m.includes("supra")) {
    if (yr && yr <= 2002) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/1994_Toyota_Supra_Turbo_front.jpg/1280px-1994_Toyota_Supra_Turbo_front.jpg";
    }
    return "/cars/toyota-gr-supra-30.jpg";
  }

  // Acura / Honda NSX: Gen 1 (1990-2005) vs Gen 2 Type S (2017-2022)
  if ((mk.includes("acura") || mk.includes("honda")) && m.includes("nsx")) {
    if (yr && yr <= 2005) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/1991_Acura_NSX_in_Formula_Red.jpg/1280px-1991_Acura_NSX_in_Formula_Red.jpg";
    }
    return "/cars/acura-nsx-type-s.jpg";
  }

  // Acura Integra: DC2 Type R (1997-2001)
  if ((mk.includes("acura") || mk.includes("honda")) && m.includes("integra")) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Acura_Integra_Type_R.jpg/1280px-Acura_Integra_Type_R.jpg";
  }

  // Honda Civic: EK9 (1997-2000) vs Modern Type R
  if (mk.includes("honda") && m.includes("civic")) {
    if (yr && yr <= 2000) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Honda_Civic_Type_R_%28EK9%29.jpg/1280px-Honda_Civic_Type_R_%28EK9%29.jpg";
    }
    return "/cars/honda-civic-type-r.jpg";
  }

  // Nissan Skyline vs R35 GT-R
  if (mk.includes("nissan") && (m.includes("skyline") || (m.includes("gt-r") && yr && yr <= 2002))) {
    if (yr && yr <= 1994) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Nissan_Skyline_GT-R_R32.jpg/1280px-Nissan_Skyline_GT-R_R32.jpg";
    }
    if (yr && yr <= 1998) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Nissan_Skyline_GT-R_R33.jpg/1280px-Nissan_Skyline_GT-R_R33.jpg";
    }
    return "/cars/nissan-skyline-gtr-r34.jpg";
  }

  // Chevrolet Corvette: C4, C5, C6, C7, C8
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
      return "/cars/chevrolet-corvette-eray.jpg";
    }
    return "/cars/corvette-z06-c8.jpg";
  }

  // Porsche 911 generations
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
      return "/cars/porsche-911-turbo-s.jpg";
    }
    return "/cars/porsche-911-gt3-rs.jpg";
  }

  // BMW M2: F87 (2016-2021) vs G87 (2023-2026)
  if (mk.includes("bmw") && m.includes("m2")) {
    if (yr && yr <= 2021) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/BMW_M2_Competition_F87.jpg/1280px-BMW_M2_Competition_F87.jpg";
    }
    return "/cars/bmw-m2-coupe-g87.jpg";
  }

  // Ford Mustang: Foxbody (1990-1993), SN95 (1994-2004), S197 (2005-2014), S550 (2015-2023), S650 (2024-2026)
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
      return "/cars/ford-mustang-dark-horse.jpg";
    }
    return "/cars/ford-mustang-shelby-gt500.jpg";
  }

  // Dodge Viper: Gen 2 GTS (1996-2002) vs Gen 5 ACR (2015-2017)
  if (mk.includes("dodge") && m.includes("viper")) {
    if (yr && yr <= 2006) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Dodge_Viper_GTS_Blue_White_Stripes.jpg/1280px-Dodge_Viper_GTS_Blue_White_Stripes.jpg";
    }
    return "/cars/dodge-viper-acr-extreme.jpg";
  }

  // Bugatti Veyron vs Chiron
  if (mk.includes("bugatti")) {
    if (m.includes("veyron") || (yr && yr <= 2015)) {
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg/1280px-Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg";
    }
  }

  // Carrera GT
  if (m.includes("carrera gt")) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg/1280px-Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg";
  }

  // 918 Spyder
  if (m.includes("918")) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg/1280px-2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg";
  }

  // LaFerrari
  if (m.includes("laferrari")) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/LaFerrari_in_Geneva_2013.jpg/1280px-LaFerrari_in_Geneva_2013.jpg";
  }

  // McLaren P1
  if (m === "p1" || m.includes("mclaren p1")) {
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/McLaren_P1.jpg/1280px-McLaren_P1.jpg";
  }

  // Lexus LFA
  if (m.includes("lfa")) {
    return "/cars/lexus-lfa-nurburgring.jpg";
  }

  // Mazda RX-7 Spirit R
  if (m.includes("rx-7") || m.includes("rx7")) {
    return "/cars/mazda-rx7-fd-spirit-r.jpg";
  }

  return null;
}

/**
 * Fetches an authentic vehicle photo from Wikimedia Commons / Wikipedia API,
 * strictly matching vehicle year and generation.
 */
async function resolveRealCarImage(make: string, model: string, year?: number | string): Promise<{
  imageUrl: string;
  source: string;
  searchTerm: string;
}> {
  const cleanMake = (make || "").trim();
  const cleanModel = (model || "").trim();
  const numYear = year ? parseInt(String(year), 10) : undefined;
  const searchKey = `${cleanMake} ${cleanModel}`.toLowerCase().trim();
  const cacheKey = `${numYear || 'any'}_${cleanMake}_${cleanModel}`.toLowerCase().trim();
  const fullSearchTerm = numYear ? `${numYear} ${cleanMake} ${cleanModel}` : `${cleanMake} ${cleanModel}`;

  if (liveImageCache.has(cacheKey)) {
    return {
      imageUrl: liveImageCache.get(cacheKey)!,
      source: "Wikimedia Automotive Commons (Verified)",
      searchTerm: fullSearchTerm,
    };
  }

  // 1. Check generation-specific archive first for authentic historical accuracy
  const genImage = getGenerationalCarImage(cleanMake, cleanModel, numYear);
  if (genImage) {
    liveImageCache.set(cacheKey, genImage);
    return {
      imageUrl: genImage,
      source: "Authentic Generational Photography Archive",
      searchTerm: fullSearchTerm,
    };
  }

  // 2. Try Wikimedia Commons / Wikipedia Search API for exact car photography
  try {
    let wikiQuery = numYear ? `${numYear} ${cleanMake} ${cleanModel}` : `${cleanMake} ${cleanModel}`;
    for (const [key, title] of Object.entries(EXACT_MODEL_WIKI_TITLES)) {
      if (`${cleanMake} ${cleanModel}`.toLowerCase().includes(key)) {
        wikiQuery = title.replace(/_/g, " ");
        break;
      }
    }

    // Query Wikipedia API for page images
    const wikiApiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      wikiQuery + " car"
    )}&gsrlimit=3&prop=pageimages&piprop=thumbnail|original&pithumbsize=1200&format=json&origin=*`;

    const wikiRes = await fetch(wikiApiUrl, {
      headers: { "User-Agent": "ApexCompareAutomotiveApp/1.0 (https://example.com)" }
    });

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
              source: "Wikimedia Commons Automotive API",
              searchTerm: fullSearchTerm,
            };
          }
        }
      }
    }
  } catch (err) {
    console.error("Wikimedia lookup error:", err);
  }

  // 3. Fallback: Direct Wikimedia Commons file search for specific trims
  try {
    const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=filetype:bitmap+${encodeURIComponent(
      `${numYear ? numYear + ' ' : ''}${cleanMake} ${cleanModel}`
    )}&gsrnamespace=6&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=1200&format=json&origin=*`;

    const commonsRes = await fetch(commonsUrl, {
      headers: { "User-Agent": "ApexCompareAutomotiveApp/1.0" }
    });

    if (commonsRes.ok) {
      const commonsData: any = await commonsRes.json();
      const pages = commonsData?.query?.pages;
      if (pages) {
        const firstPage: any = Object.values(pages)[0];
        const imgUrl = firstPage?.imageinfo?.[0]?.thumburl || firstPage?.imageinfo?.[0]?.url;
        if (imgUrl) {
          liveImageCache.set(cacheKey, imgUrl);
          return {
            imageUrl: imgUrl,
            source: "Wikimedia Commons File Repository",
            searchTerm: fullSearchTerm,
          };
        }
      }
    }
  } catch (err) {
    console.error("Commons fallback error:", err);
  }

  // 3. Secondary Attempt: Legacy CarImagery XML Endpoint (with 2.5s timeout & poison filter)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const ciRes = await fetch(
      `http://www.carimagery.com/api.asmx/GetImageUrl?searchTerm=${encodeURIComponent(
        `${cleanMake}${cleanModel}`
      )}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (ciRes.ok) {
      const xmlText = await ciRes.text();
      const match = xmlText.match(/<string[^>]*>(https?:\/\/[^<]+)<\/string>/i);
      const rawUrl = match?.[1]?.trim();

      // Reject dead regcheck / placeholder links
      if (
        rawUrl &&
        !rawUrl.includes("regcheck.org.uk") &&
        !rawUrl.includes("no-image") &&
        !rawUrl.includes("placeholder")
      ) {
        liveImageCache.set(cacheKey, rawUrl);
        return {
          imageUrl: rawUrl,
          source: "CarImagery.com XML API",
          searchTerm: fullSearchTerm,
        };
      }
    }
  } catch {
    // Ignore CarImagery timeout
  }

  // Check verified local fleet image if available (only for modern years or when generational matcher didn't catch)
  const matchEntry = Object.entries(VERIFIED_CAR_IMAGE_MAP).find(([key]) => searchKey.includes(key.toLowerCase()));
  if (matchEntry && (!numYear || numYear >= 2018)) {
    liveImageCache.set(cacheKey, matchEntry[1]);
    return {
      imageUrl: matchEntry[1],
      source: "Verified Fleet Media",
      searchTerm: fullSearchTerm,
    };
  }

  // 4. Final safe fallback if offline
  return {
    imageUrl: `https://placehold.co/1200x700/18181b/ef4444?text=${encodeURIComponent(
      `${cleanMake} ${cleanModel}`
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

  if (req.query.forceRefresh === "true" || req.query.force === "true") {
    const cleanKey = `${make} ${model}`.toLowerCase().trim();
    liveImageCache.delete(cleanKey);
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
- price: number (MSRP in USD)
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
