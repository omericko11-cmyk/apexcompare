import brakeKitImg from '../assets/images/part_big_brake_kit_1797755849990.jpg';
import coiloverImg from '../assets/images/part_coilover_suspension_1797755852209.jpg';
import exhaustImg from '../assets/images/part_titanium_exhaust_1797755852325.jpg';
import turboImg from '../assets/images/part_billet_turbocharger_1797755851942.jpg';
import wheelTireImg from '../assets/images/part_forged_wheel_tire_1797755852324.jpg';
import carbonWingImg from '../assets/images/part_carbon_aero_wing_1797755854136.jpg';

export const PART_STUDIO_IMAGES = {
  brakes: brakeKitImg,
  coilovers: coiloverImg,
  exhaust: exhaustImg,
  turbo: turboImg,
  supercharger: '/parts/supercharger.svg',
  wheelTire: wheelTireImg,
  carbonWing: carbonWingImg,
  intake: '/parts/carbon-intake.svg',
  intercooler: '/parts/intercooler.svg',
  ecuTuner: '/parts/ecu-tuner.svg'
} as const;

/**
 * Resolves an accurate component-specific studio image based on part name and category.
 * Used across Parts Comparison, Build Your Own, and YMM Parts Finder.
 */
export function getAccuratePartImage(category: string, partName: string = ''): string {
  const combined = `${category} ${partName}`.toLowerCase();

  if (
    combined.includes('supercharger') ||
    combined.includes('whipple') ||
    combined.includes('blower')
  ) {
    return PART_STUDIO_IMAGES.supercharger;
  }

  if (
    combined.includes('intercooler') ||
    combined.includes('radiator') ||
    combined.includes('heat exchanger') ||
    combined.includes('cooling') ||
    combined.includes('oil cooler')
  ) {
    return PART_STUDIO_IMAGES.intercooler;
  }

  if (
    combined.includes('intake') ||
    combined.includes('airbox') ||
    combined.includes('filter') ||
    combined.includes('eventuri') ||
    combined.includes('plenum')
  ) {
    return PART_STUDIO_IMAGES.intake;
  }

  if (
    combined.includes('ecu') ||
    combined.includes('accessport') ||
    combined.includes('tuner') ||
    combined.includes('tune') ||
    combined.includes('flash') ||
    combined.includes('calibration') ||
    combined.includes('inverter') ||
    combined.includes('electronic') ||
    combined.includes('module')
  ) {
    return PART_STUDIO_IMAGES.ecuTuner;
  }

  if (
    combined.includes('brake') ||
    combined.includes('rotor') ||
    combined.includes('caliper') ||
    combined.includes('brembo') ||
    combined.includes('stoptech') ||
    combined.includes('pad')
  ) {
    return PART_STUDIO_IMAGES.brakes;
  }

  if (
    combined.includes('coilover') ||
    combined.includes('suspension') ||
    combined.includes('damper') ||
    combined.includes('strut') ||
    combined.includes('shock') ||
    combined.includes('spring') ||
    combined.includes('ohlins') ||
    combined.includes('öhlins') ||
    combined.includes('kw v') ||
    combined.includes('sway')
  ) {
    return PART_STUDIO_IMAGES.coilovers;
  }

  if (
    combined.includes('exhaust') ||
    combined.includes('muffler') ||
    combined.includes('cat-back') ||
    combined.includes('catback') ||
    combined.includes('akrapovi') ||
    combined.includes('borla') ||
    combined.includes('armytrix') ||
    combined.includes('downpipe') ||
    combined.includes('header') ||
    combined.includes('tailpipe')
  ) {
    return PART_STUDIO_IMAGES.exhaust;
  }

  if (
    combined.includes('wing') ||
    combined.includes('spoiler') ||
    combined.includes('splitter') ||
    combined.includes('diffuser') ||
    combined.includes('aero') ||
    combined.includes('body') ||
    combined.includes('exterior') ||
    combined.includes('hood') ||
    combined.includes('drs')
  ) {
    return PART_STUDIO_IMAGES.carbonWing;
  }

  if (
    combined.includes('wheel') ||
    combined.includes('tire') ||
    combined.includes('rim') ||
    combined.includes('michelin') ||
    combined.includes('continental') ||
    combined.includes('bbs') ||
    combined.includes('volk') ||
    combined.includes('te37') ||
    combined.includes('cup 2')
  ) {
    return PART_STUDIO_IMAGES.wheelTire;
  }

  if (
    combined.includes('turbo') ||
    combined.includes('garrett') ||
    combined.includes('pure900') ||
    combined.includes('engine') ||
    combined.includes('powertrain') ||
    combined.includes('drivetrain') ||
    combined.includes('motor')
  ) {
    return PART_STUDIO_IMAGES.turbo;
  }

  return PART_STUDIO_IMAGES.turbo;
}
