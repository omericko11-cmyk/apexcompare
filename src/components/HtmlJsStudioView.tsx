import React, { useState, useMemo } from 'react';
import { 
  Code2, 
  FileCode, 
  Palette, 
  Play, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  Eye, 
  Sparkles, 
  Layers, 
  Zap, 
  CheckCircle2,
  Laptop,
  Maximize2
} from 'lucide-react';
import { INITIAL_CARS } from '../data/carsData';
import { Car, UnitSystem } from '../types';

interface HtmlJsStudioViewProps {
  currentCars: Car[];
  unitSystem: UnitSystem;
  isDarkMode: boolean;
}

export const HtmlJsStudioView: React.FC<HtmlJsStudioViewProps> = ({
  currentCars,
  unitSystem,
  isDarkMode
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'preview' | 'html' | 'css' | 'js' | 'all'>('preview');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  // Generate the complete standalone single-file HTML + CSS + JS app
  const standaloneHtml = useMemo(() => {
    // Generate JSON string for top cars
    const carsDataJson = JSON.stringify(
      currentCars.slice(0, 15).map(c => ({
        id: c.id,
        make: c.make,
        model: c.model,
        year: c.year,
        price: c.price,
        hp: c.hp,
        torque: c.torque,
        weight: c.weight,
        topSpeed: c.topSpeed,
        zeroToSixty: c.zeroToSixty,
        brakingDistance: c.brakingDistance,
        drivetrain: c.drivetrain,
        transmission: c.transmission,
        engine: c.engine,
        downforce: c.downforce,
        downforceSpeedMph: c.downforceSpeedMph,
        lapTime: c.lapTime,
        lapTimeSeconds: c.lapTimeSeconds,
        imageUrl: c.imageUrl
      })),
      null,
      2
    );

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ApexCompare GT Studio — Performance Benchmark & Comparison</title>
  <meta name="description" content="HTML, CSS and JavaScript automotive benchmarking studio. Compare supercars, lap times, aerodynamic downforce, and simulate 1/4 mile drag races." />
  <!-- Google Fonts: Barlow Condensed & Outfit & JetBrains Mono -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700&family=Outfit:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  
  <style>
    /* ==========================================================================
       APEXCOMPARE GT STUDIO — RACING THEME STYLESHEET (CSS)
       ========================================================================== */
    :root {
      --racing-red: #dc2626;
      --racing-crimson: #991b1b;
      --racing-light: #fef2f2;
      --racing-accent: #f59e0b;
      --bg-primary: #09090b;
      --bg-surface: #18181b;
      --bg-card: #27272a;
      --border-subtle: #3f3f46;
      --text-main: #f4f4f5;
      --text-muted: #a1a1aa;
      --font-heading: 'Barlow Condensed', sans-serif;
      --font-body: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-mono: 'JetBrains Mono', monospace;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      background-color: var(--bg-primary);
      color: var(--text-main);
      font-family: var(--font-body);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    /* Red Racing Header */
    header.racing-header {
      background: rgba(24, 24, 27, 0.95);
      border-bottom: 2px solid var(--racing-red);
      position: sticky;
      top: 0;
      z-index: 100;
      backdrop-filter: blur(10px);
    }

    .header-container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 0.85rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .brand-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .brand-icon {
      width: 38px;
      height: 38px;
      background: linear-gradient(135deg, var(--racing-red), var(--racing-crimson));
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 1.25rem;
      color: #fff;
      box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4);
    }

    .brand-title {
      font-family: var(--font-heading);
      font-size: 1.5rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .brand-title span {
      color: var(--racing-red);
    }

    .badge-gt {
      background: rgba(220, 38, 38, 0.15);
      color: #ef4444;
      border: 1px solid rgba(220, 38, 38, 0.4);
      font-size: 0.65rem;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 700;
      text-transform: uppercase;
      margin-left: 6px;
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .btn {
      font-family: var(--font-body);
      font-size: 0.825rem;
      font-weight: 700;
      padding: 0.5rem 0.85rem;
      border-radius: 6px;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-main);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      transition: all 0.2s ease;
    }

    .btn:hover {
      background: #3f3f46;
      border-color: #71717a;
    }

    .btn-red {
      background: var(--racing-red);
      color: #fff;
      border-color: var(--racing-crimson);
    }

    .btn-red:hover {
      background: #b91c1c;
    }

    /* Main Container */
    main.container {
      max-width: 1280px;
      margin: 2rem auto;
      padding: 0 1.5rem 4rem;
    }

    .section-title {
      font-family: var(--font-heading);
      font-size: 1.75rem;
      font-weight: 700;
      text-transform: uppercase;
      margin-bottom: 0.5rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .section-desc {
      color: var(--text-muted);
      font-size: 0.9rem;
      margin-bottom: 1.5rem;
    }

    /* Selector Bar */
    .slot-bar {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
      margin-bottom: 2rem;
    }

    .slot-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    .slot-header {
      padding: 0.65rem 1rem;
      background: rgba(0, 0, 0, 0.4);
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border-subtle);
    }

    .slot-label {
      font-family: var(--font-heading);
      font-weight: 800;
      text-transform: uppercase;
      font-size: 0.85rem;
      color: var(--racing-red);
    }

    .slot-select {
      background: var(--bg-card);
      color: #fff;
      border: 1px solid var(--border-subtle);
      padding: 0.4rem 0.6rem;
      border-radius: 6px;
      font-size: 0.8rem;
      font-family: var(--font-body);
      font-weight: 600;
      outline: none;
      cursor: pointer;
    }

    .car-img-box {
      position: relative;
      width: 100%;
      height: 180px;
      background: #121214;
      overflow: hidden;
    }

    .car-img-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.3s ease;
    }

    .car-img-box:hover img {
      transform: scale(1.05);
    }

    .car-badge-overlay {
      position: absolute;
      top: 8px;
      right: 8px;
      background: rgba(0, 0, 0, 0.8);
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }

    .car-summary-box {
      padding: 1rem;
    }

    .car-name {
      font-family: var(--font-heading);
      font-size: 1.35rem;
      font-weight: 800;
      text-transform: uppercase;
    }

    .car-make {
      color: var(--racing-red);
    }

    .car-quick-specs {
      display: flex;
      gap: 1rem;
      margin-top: 0.5rem;
      font-size: 0.8rem;
      color: var(--text-muted);
      font-family: var(--font-mono);
    }

    /* Comparison Table (Semantic HTML5 table) */
    .table-wrapper {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      overflow-x: auto;
      margin-bottom: 2.5rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
    }

    table.benchmark-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    table.benchmark-table th,
    table.benchmark-table td {
      padding: 0.85rem 1.25rem;
      border-bottom: 1px solid var(--border-subtle);
    }

    table.benchmark-table th {
      background: rgba(0, 0, 0, 0.5);
      font-family: var(--font-heading);
      font-size: 0.85rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
    }

    table.benchmark-table tr.category-row td {
      background: rgba(220, 38, 38, 0.1);
      color: #ef4444;
      font-family: var(--font-heading);
      font-size: 0.85rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    table.benchmark-table td.spec-name {
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--text-main);
      width: 250px;
    }

    table.benchmark-table td.spec-val {
      font-family: var(--font-mono);
      font-size: 0.925rem;
      font-weight: 700;
    }

    .winner-val {
      color: #22c55e !important;
      position: relative;
    }

    .winner-pill {
      display: inline-block;
      font-size: 0.65rem;
      padding: 1px 6px;
      background: rgba(34, 197, 94, 0.2);
      border: 1px solid rgba(34, 197, 94, 0.4);
      color: #4ade80;
      border-radius: 4px;
      margin-left: 6px;
      font-family: var(--font-body);
    }

    /* Drag Race Strip Section */
    .drag-section {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 2.5rem;
    }

    .drag-track {
      background: #111;
      border: 2px dashed #333;
      border-radius: 8px;
      padding: 1rem;
      margin: 1.5rem 0;
      position: relative;
      overflow: hidden;
    }

    .drag-lane {
      position: relative;
      height: 54px;
      border-bottom: 1px dashed #444;
      display: flex;
      align-items: center;
      margin-bottom: 0.5rem;
    }

    .drag-lane:last-child {
      border-bottom: none;
      margin-bottom: 0;
    }

    .drag-car-dot {
      position: absolute;
      left: 0;
      width: 44px;
      height: 28px;
      background: var(--racing-red);
      color: #fff;
      font-size: 0.7rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      box-shadow: 0 0 10px rgba(220, 38, 38, 0.8);
      transition: left 0.05s linear;
    }

    .finish-line {
      position: absolute;
      right: 20px;
      top: 0;
      bottom: 0;
      width: 8px;
      background: repeating-linear-gradient(
        45deg,
        #fff,
        #fff 6px,
        #000 6px,
        #000 12px
      );
      z-index: 10;
    }

    /* Lap Time Bar Chart */
    .bars-section {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 1.5rem;
    }

    .lap-bar-row {
      margin-bottom: 1rem;
    }

    .lap-bar-label {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      font-weight: 700;
      margin-bottom: 0.35rem;
    }

    .lap-bar-bg {
      height: 18px;
      background: var(--bg-card);
      border-radius: 999px;
      overflow: hidden;
      display: flex;
    }

    .lap-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--racing-red), var(--racing-accent));
      border-radius: 999px;
      transition: width 0.6s ease;
    }

    footer.racing-footer {
      border-top: 1px solid var(--border-subtle);
      padding: 2rem 1.5rem;
      text-align: center;
      font-size: 0.8rem;
      color: var(--text-muted);
    }
  </style>
</head>
<body>
  <!-- HEADER -->
  <header class="racing-header">
    <div class="header-container">
      <div class="brand-group">
        <div class="brand-icon">GT</div>
        <div>
          <h1 class="brand-title">Apex<span>Compare</span> <span class="badge-gt">HTML + JS + CSS</span></h1>
        </div>
      </div>

      <nav class="nav-actions">
        <button id="toggle-units-btn" class="btn" onclick="toggleUnits()">
          <span id="unit-label">Units: Imperial (mph, hp, lbs)</span>
        </button>
        <button class="btn btn-red" onclick="startDragRace()">
          🏁 Run 1/4 Mile Drag Race
        </button>
      </nav>
    </div>
  </header>

  <!-- MAIN VIEWPORT -->
  <main class="container">
    <!-- SECTION 1: VEHICLE SELECTORS -->
    <section>
      <h2 class="section-title">Selected Vehicles</h2>
      <p class="section-desc">Choose up to 3 cars to compare in the real-time HTML5 performance matrix.</p>
      
      <div class="slot-bar" id="slot-cards-container">
        <!-- Rendered dynamically by JavaScript -->
      </div>
    </section>

    <!-- SECTION 2: 1/4 MILE DRAG SIMULATOR -->
    <section class="drag-section">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <h2 class="section-title">1/4 Mile Drag Strip Simulator</h2>
        <button class="btn btn-red" onclick="startDragRace()">Launch Race</button>
      </div>
      <p class="section-desc">Real-time dynamic JavaScript physics engine calculating traction, acceleration, and elapsed quarter-mile times.</p>
      
      <div class="drag-track" id="drag-track-lanes">
        <div class="finish-line" title="Finish Line (1320 ft)"></div>
        <!-- Lanes rendered dynamically -->
      </div>
      <div id="race-results" style="font-family: var(--font-mono); font-size: 0.85rem; color: #4ade80;"></div>
    </section>

    <!-- SECTION 3: SPECIFICATION MATRIX TABLE -->
    <section>
      <h2 class="section-title">Benchmark Specification Matrix</h2>
      <p class="section-desc">Semantic HTML5 table comparing horsepower, power-to-weight, lap times, and aerodynamic downforce.</p>
      
      <div class="table-wrapper">
        <table class="benchmark-table" id="spec-table">
          <!-- Rendered dynamically by JavaScript -->
        </table>
      </div>
    </section>

    <!-- SECTION 4: NÜRBURGRING LAP TIMES -->
    <section class="bars-section">
      <h2 class="section-title">Nürburgring Nordschleife Benchmark Lap Times</h2>
      <p class="section-desc">Visual HTML & CSS performance bars comparing official verified lap durations.</p>
      <div id="lap-bars-container">
        <!-- Rendered dynamically -->
      </div>
    </section>
  </main>

  <footer class="racing-footer">
    <p>ApexCompare GT Studio &bull; Built with Semantic HTML5, CSS Styling, and Dynamic JavaScript.</p>
  </footer>

  <!-- ==========================================================================
       JAVASCRIPT (DYNAMIC ENGINE & REAL-TIME PHYSICS)
       ========================================================================== -->
  <script>
    // Car Catalog Database
    const CARS_DATABASE = ${carsDataJson};

    // State
    let unitSystem = 'imperial'; // 'imperial' or 'metric'
    let selectedIds = [
      CARS_DATABASE[0] ? CARS_DATABASE[0].id : '',
      CARS_DATABASE[1] ? CARS_DATABASE[1].id : '',
      CARS_DATABASE[2] ? CARS_DATABASE[2].id : ''
    ];

    // Helper: format money
    function formatCurrency(val) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
    }

    // Helper: unit conversion
    function formatPower(hp) {
      if (unitSystem === 'metric') {
        const kw = Math.round(hp * 0.7457);
        return kw + ' kW (' + hp + ' PS)';
      }
      return hp + ' HP';
    }

    function formatWeight(lbs) {
      if (unitSystem === 'metric') {
        return Math.round(lbs * 0.453592) + ' kg';
      }
      return lbs.toLocaleString() + ' lbs';
    }

    function formatSpeed(mph) {
      if (unitSystem === 'metric') {
        return Math.round(mph * 1.60934) + ' km/h';
      }
      return mph + ' mph';
    }

    function formatDownforce(lbs, speedMph) {
      if (!lbs) return 'Standard Aero';
      if (unitSystem === 'metric') {
        return Math.round(lbs * 0.453592) + ' kg @ ' + Math.round((speedMph || 177) * 1.60934) + ' km/h';
      }
      return lbs + ' lbs @ ' + (speedMph || 177) + ' mph';
    }

    // Toggle units
    function toggleUnits() {
      unitSystem = unitSystem === 'imperial' ? 'metric' : 'imperial';
      document.getElementById('unit-label').textContent = 
        unitSystem === 'imperial' ? 'Units: Imperial (mph, hp, lbs)' : 'Units: Metric (km/h, kW, kg)';
      renderAll();
    }

    // Select car for slot
    function selectCar(slotIdx, carId) {
      selectedIds[slotIdx] = carId;
      renderAll();
    }

    // Render Cards
    function renderCards() {
      const container = document.getElementById('slot-cards-container');
      container.innerHTML = '';

      selectedIds.forEach((id, idx) => {
        const car = CARS_DATABASE.find(c => c.id === id) || CARS_DATABASE[0];
        const card = document.createElement('article');
        card.className = 'slot-card';

        let optionsHtml = '';
        CARS_DATABASE.forEach(c => {
          optionsHtml += '<option value="' + c.id + '" ' + (c.id === car.id ? 'selected' : '') + '>' + c.year + ' ' + c.make + ' ' + c.model + '</option>';
        });

        card.innerHTML = 
          '<div class="slot-header">' +
            '<span class="slot-label">Slot ' + (idx + 1) + '</span>' +
            '<select class="slot-select" onchange="selectCar(' + idx + ', this.value)">' +
              optionsHtml +
            '</select>' +
          '</div>' +
          '<div class="car-img-box">' +
            '<img src="' + car.imageUrl + '" alt="' + car.make + ' ' + car.model + '" onerror="this.src=\\'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80\\'" />' +
            '<span class="car-badge-overlay">' + car.drivetrain + '</span>' +
          '</div>' +
          '<div class="car-summary-box">' +
            '<h3 class="car-name"><span class="car-make">' + car.make + '</span> ' + car.model + '</h3>' +
            '<div class="car-quick-specs">' +
              '<span>' + formatPower(car.hp) + '</span> &bull; ' +
              '<span>0-60: ' + car.zeroToSixty + 's</span> &bull; ' +
              '<span>' + formatCurrency(car.price) + '</span>' +
            '</div>' +
          '</div>';
        
        container.appendChild(card);
      });
    }

    // Render Benchmark Matrix Table
    function renderTable() {
      const table = document.getElementById('spec-table');
      const activeCars = selectedIds.map(id => CARS_DATABASE.find(c => c.id === id) || CARS_DATABASE[0]);

      // Calculate winners
      const maxHp = Math.max(...activeCars.map(c => c.hp));
      const min060 = Math.min(...activeCars.map(c => c.zeroToSixty));
      const maxSpeed = Math.max(...activeCars.map(c => c.topSpeed));
      const minLap = Math.min(...activeCars.map(c => c.lapTimeSeconds || 999));
      const maxDf = Math.max(...activeCars.map(c => c.downforce || 0));

      let html = '<thead><tr><th>Specification</th>';
      activeCars.forEach(c => {
        html += '<th>' + c.year + ' ' + c.make + ' ' + c.model + '</th>';
      });
      html += '</tr></thead><tbody>';

      // Category 1: Power & Performance
      html += '<tr class="category-row"><td colspan="' + (activeCars.length + 1) + '">Engine & Track Performance</td></tr>';

      // Row: Horsepower
      html += '<tr><td class="spec-name">Peak Horsepower</td>';
      activeCars.forEach(c => {
        const isWin = c.hp === maxHp;
        html += '<td class="spec-val ' + (isWin ? 'winner-val' : '') + '">' + formatPower(c.hp) + (isWin ? '<span class="winner-pill">Best</span>' : '') + '</td>';
      });
      html += '</tr>';

      // Row: 0-60 mph
      html += '<tr><td class="spec-name">0-60 mph (0-100 km/h)</td>';
      activeCars.forEach(c => {
        const isWin = c.zeroToSixty === min060;
        html += '<td class="spec-val ' + (isWin ? 'winner-val' : '') + '">' + c.zeroToSixty + 's' + (isWin ? '<span class="winner-pill">Quickest</span>' : '') + '</td>';
      });
      html += '</tr>';

      // Row: Top Speed
      html += '<tr><td class="spec-name">Top Speed</td>';
      activeCars.forEach(c => {
        const isWin = c.topSpeed === maxSpeed;
        html += '<td class="spec-val ' + (isWin ? 'winner-val' : '') + '">' + formatSpeed(c.topSpeed) + (isWin ? '<span class="winner-pill">Fastest</span>' : '') + '</td>';
      });
      html += '</tr>';

      // Row: Nürburgring Lap Time
      html += '<tr><td class="spec-name">Nürburgring Nordschleife Lap</td>';
      activeCars.forEach(c => {
        const isWin = c.lapTimeSeconds && c.lapTimeSeconds === minLap;
        html += '<td class="spec-val ' + (isWin ? 'winner-val' : '') + '">' + (c.lapTime || 'N/A') + (isWin ? '<span class="winner-pill">Lap Record</span>' : '') + '</td>';
      });
      html += '</tr>';

      // Row: Aerodynamic Downforce
      html += '<tr><td class="spec-name">Aerodynamic Downforce</td>';
      activeCars.forEach(c => {
        const isWin = (c.downforce || 0) > 0 && c.downforce === maxDf;
        html += '<td class="spec-val ' + (isWin ? 'winner-val' : '') + '">' + formatDownforce(c.downforce, c.downforceSpeedMph) + (isWin ? '<span class="winner-pill">Aero King</span>' : '') + '</td>';
      });
      html += '</tr>';

      // Row: Curb Weight
      html += '<tr><td class="spec-name">Curb Weight</td>';
      activeCars.forEach(c => {
        html += '<td class="spec-val">' + formatWeight(c.weight) + '</td>';
      });
      html += '</tr>';

      // Row: Market Price
      html += '<tr><td class="spec-name">Est. Market Price</td>';
      activeCars.forEach(c => {
        html += '<td class="spec-val" style="color:#f59e0b;">' + formatCurrency(c.price) + '</td>';
      });
      html += '</tr>';

      html += '</tbody>';
      table.innerHTML = html;
    }

    // Render Lap Time Bars
    function renderLapBars() {
      const container = document.getElementById('lap-bars-container');
      const activeCars = selectedIds.map(id => CARS_DATABASE.find(c => c.id === id) || CARS_DATABASE[0]);
      const validLaps = activeCars.filter(c => c.lapTimeSeconds);
      if (validLaps.length === 0) return;

      const fastest = Math.min(...validLaps.map(c => c.lapTimeSeconds));
      let html = '';

      activeCars.forEach(c => {
        const pct = c.lapTimeSeconds ? Math.max(30, Math.round((fastest / c.lapTimeSeconds) * 100)) : 20;
        html += 
          '<div class="lap-bar-row">' +
            '<div class="lap-bar-label">' +
              '<span>' + c.make + ' ' + c.model + '</span>' +
              '<span style="font-family: var(--font-mono); color: #f59e0b;">' + (c.lapTime || 'N/A') + '</span>' +
            '</div>' +
            '<div class="lap-bar-bg">' +
              '<div class="lap-bar-fill" style="width: ' + pct + '%;"></div>' +
            '</div>' +
          '</div>';
      });

      container.innerHTML = html;
    }

    // Render Drag Track Lanes
    function renderDragTrack() {
      const track = document.getElementById('drag-track-lanes');
      const activeCars = selectedIds.map(id => CARS_DATABASE.find(c => c.id === id) || CARS_DATABASE[0]);

      let html = '<div class="finish-line" title="Finish Line (1320 ft)"></div>';
      activeCars.forEach((c, idx) => {
        html += 
          '<div class="drag-lane">' +
            '<div id="drag-car-' + idx + '" class="drag-car-dot">' + c.make.substring(0, 3) + '</div>' +
            '<span style="margin-left: 60px; font-size: 0.75rem; color: #888;">Lane ' + (idx + 1) + ': ' + c.make + ' ' + c.model + '</span>' +
          '</div>';
      });

      track.innerHTML = html;
    }

    // Run Drag Race Simulation
    let raceInterval = null;
    function startDragRace() {
      if (raceInterval) clearInterval(raceInterval);
      const activeCars = selectedIds.map(id => CARS_DATABASE.find(c => c.id === id) || CARS_DATABASE[0]);
      
      // Reset positions
      activeCars.forEach((_, idx) => {
        const el = document.getElementById('drag-car-' + idx);
        if (el) el.style.left = '0%';
      });

      const resultsDiv = document.getElementById('race-results');
      resultsDiv.textContent = '🚦 Christmas tree staged... GREEN LIGHT! 🚀';

      const start = performance.now();
      const laneWidth = document.getElementById('drag-track-lanes').clientWidth - 80;

      // Realistic 1/4 mile simulation based on 0-60 and hp/weight
      const carStats = activeCars.map(c => {
        // Quarter mile formula approx: 5.92 * (weight / hp) ^ 0.333
        const qmTime = Math.max(8.5, 5.92 * Math.pow(c.weight / c.hp, 0.333));
        return { car: c, qmTime: qmTime };
      });

      const winner = [...carStats].sort((a, b) => a.qmTime - b.qmTime)[0];

      const durationMs = 3000; // Animation lasts 3 seconds
      raceInterval = setInterval(() => {
        const elapsed = performance.now() - start;
        const progress = Math.min(1, elapsed / durationMs);

        carStats.forEach((st, idx) => {
          const el = document.getElementById('drag-car-' + idx);
          if (el) {
            // Speed curve factoring in individual quarter mile times
            const factor = (winner.qmTime / st.qmTime);
            const currentPct = Math.min(94, Math.pow(progress, 1.4) * 94 * factor);
            el.style.left = currentPct + '%';
          }
        });

        if (progress >= 1) {
          clearInterval(raceInterval);
          resultsDiv.innerHTML = 
            '🏆 WINNER: <strong>' + winner.car.make + ' ' + winner.car.model + '</strong> with an estimated 1/4 mile time of <strong>' + winner.qmTime.toFixed(2) + 's</strong>!';
        }
      }, 30);
    }

    // Master render function
    function renderAll() {
      renderCards();
      renderTable();
      renderLapBars();
      renderDragTrack();
    }

    // Initialize upon page load
    window.addEventListener('DOMContentLoaded', renderAll);
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      renderAll();
    }
  </script>
</body>
</html>`;
  }, [currentCars, unitSystem]);

  // Extract separate parts for viewing
  const htmlMarkupOnly = useMemo(() => {
    const match = standaloneHtml.match(/<body>([\s\S]*?)<script>/);
    return match ? match[1].trim() : standaloneHtml;
  }, [standaloneHtml]);

  const cssStyleOnly = useMemo(() => {
    const match = standaloneHtml.match(/<style>([\s\S]*?)<\/style>/);
    return match ? match[1].trim() : '';
  }, [standaloneHtml]);

  const jsScriptOnly = useMemo(() => {
    const match = standaloneHtml.match(/<script>([\s\S]*?)<\/script>/);
    return match ? match[1].trim() : '';
  }, [standaloneHtml]);

  const handleCopy = (text: string, sectionName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionName);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([standaloneHtml], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apex-compare-performance-studio.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner explaining HTML, Style & JavaScript Architecture */}
      <header className="bg-linear-to-r from-red-950/60 via-zinc-900 to-zinc-950 p-6 rounded-2xl border border-red-900/40 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-red-600 text-white rounded-lg shadow-xs">
                <Code2 className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-black font-condensed uppercase tracking-tight text-white">
                HTML, CSS & JavaScript Architecture Studio
              </h2>
              <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                Standalone &bull; 0 Dependencies
              </span>
            </div>
            <p className="text-xs text-zinc-300 max-w-2xl">
              This project is built on semantic <strong className="text-white">HTML5</strong> structure, customized with racing-theme <strong className="text-red-400">CSS styles</strong>, and powered by dynamic <strong className="text-amber-400">JavaScript</strong> for live car benchmarking, drag race simulations, and downforce aerodynamics.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="download-html-standalone-btn"
              onClick={handleDownloadHtml}
              className="flex items-center gap-2 px-4 py-2 bg-linear-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              title="Download self-contained HTML file"
            >
              <Download className="w-4 h-4" />
              <span>Download .HTML File</span>
            </button>
            <button
              id="copy-all-standalone-btn"
              onClick={() => handleCopy(standaloneHtml, 'all')}
              className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs rounded-xl border border-zinc-700 shadow-xs transition-all cursor-pointer"
            >
              {copiedSection === 'all' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy HTML Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub Navigation Tabs */}
        <nav className="flex items-center gap-2 mt-6 pt-4 border-t border-zinc-800/80 overflow-x-auto">
          <button
            id="subtab-live-preview"
            onClick={() => setActiveSubTab('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'preview'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Live Interactive HTML App</span>
          </button>

          <button
            id="subtab-html-markup"
            onClick={() => setActiveSubTab('html')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'html'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <FileCode className="w-3.5 h-3.5 text-orange-400" />
            <span>Semantic HTML5 Markup</span>
          </button>

          <button
            id="subtab-css-style"
            onClick={() => setActiveSubTab('css')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'css'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-blue-400" />
            <span>CSS Stylesheet (Style)</span>
          </button>

          <button
            id="subtab-js-script"
            onClick={() => setActiveSubTab('js')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'js'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>JavaScript Engine (Scripts)</span>
          </button>

          <button
            id="subtab-all-in-one"
            onClick={() => setActiveSubTab('all')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'all'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Full Single-File Bundle</span>
          </button>
        </nav>
      </header>

      {/* Content Area */}
      {activeSubTab === 'preview' && (
        <article className="space-y-3">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Laptop className="w-4 h-4 text-emerald-400" />
              <span>Live Sandboxed HTML5 + CSS + JavaScript Runner (Zero Dependencies)</span>
            </div>
            <span className="text-[11px] font-mono text-zinc-500">
              Renders standard HTML DOM with Vanilla JS and CSS
            </span>
          </div>

          <div className="w-full h-[800px] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-lg bg-zinc-950">
            <iframe
              title="ApexCompare HTML+JS Live Preview"
              srcDoc={standaloneHtml}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-modals"
            />
          </div>
        </article>
      )}

      {activeSubTab === 'html' && (
        <article className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <FileCode className="w-4 h-4 text-orange-400" />
              <span>Semantic HTML5 Structure (`index.html`)</span>
            </h3>
            <button
              onClick={() => handleCopy(htmlMarkupOnly, 'html')}
              className="flex items-center gap-1 text-xs font-bold px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg cursor-pointer border border-zinc-700"
            >
              {copiedSection === 'html' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSection === 'html' ? 'Copied HTML' : 'Copy HTML'}</span>
            </button>
          </div>
          <pre className="p-4 bg-zinc-950 text-zinc-300 font-mono text-xs rounded-xl overflow-x-auto max-h-[600px] border border-zinc-800 custom-scrollbar leading-relaxed">
            <code>{htmlMarkupOnly}</code>
          </pre>
        </article>
      )}

      {activeSubTab === 'css' && (
        <article className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Palette className="w-4 h-4 text-blue-400" />
              <span>Styling & Visual Design (`styles.css`)</span>
            </h3>
            <button
              onClick={() => handleCopy(cssStyleOnly, 'css')}
              className="flex items-center gap-1 text-xs font-bold px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg cursor-pointer border border-zinc-700"
            >
              {copiedSection === 'css' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSection === 'css' ? 'Copied CSS' : 'Copy CSS'}</span>
            </button>
          </div>
          <pre className="p-4 bg-zinc-950 text-zinc-300 font-mono text-xs rounded-xl overflow-x-auto max-h-[600px] border border-zinc-800 custom-scrollbar leading-relaxed">
            <code>{cssStyleOnly}</code>
          </pre>
        </article>
      )}

      {activeSubTab === 'js' && (
        <article className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Dynamic Engine & Physics (`app.js`)</span>
            </h3>
            <button
              onClick={() => handleCopy(jsScriptOnly, 'js')}
              className="flex items-center gap-1 text-xs font-bold px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg cursor-pointer border border-zinc-700"
            >
              {copiedSection === 'js' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSection === 'js' ? 'Copied JavaScript' : 'Copy JavaScript'}</span>
            </button>
          </div>
          <pre className="p-4 bg-zinc-950 text-zinc-300 font-mono text-xs rounded-xl overflow-x-auto max-h-[600px] border border-zinc-800 custom-scrollbar leading-relaxed">
            <code>{jsScriptOnly}</code>
          </pre>
        </article>
      )}

      {activeSubTab === 'all' && (
        <article className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-red-500" />
              <span>Complete Standalone Document (`index.html`)</span>
            </h3>
            <button
              onClick={() => handleCopy(standaloneHtml, 'all-full')}
              className="flex items-center gap-1 text-xs font-bold px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg cursor-pointer border border-zinc-700"
            >
              {copiedSection === 'all-full' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSection === 'all-full' ? 'Copied Full Document' : 'Copy Full Document'}</span>
            </button>
          </div>
          <pre className="p-4 bg-zinc-950 text-zinc-300 font-mono text-xs rounded-xl overflow-x-auto max-h-[600px] border border-zinc-800 custom-scrollbar leading-relaxed">
            <code>{standaloneHtml}</code>
          </pre>
        </article>
      )}
    </section>
  );
};
