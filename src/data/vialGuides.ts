export interface VialGuide {
  slug: string;
  productName: string;
  vialAmountMg: number;
  /** PSA's standard bacteriostatic water volume for this vial. */
  standardDiluentMl: number;
  alternativeDiluentMl: number[];
  storeSlug: string;
  sku: string;
  storage: string[];
  /** Product photo served from /vials/. */
  image: string;
  /** Shown when the vial contains more than one compound. */
  blend?: { components: { name: string; mg: number }[] };
}

const STORE = 'https://www.peptide-south-africa.com';

const AFTER_MIXING = 'After mixing: keep it in the fridge (2–8 °C). Don’t freeze it.';
const LABEL_FIRST = 'Before mixing: follow the storage instructions on the vial label.';

/**
 * Single-compound vial. PSA standard water: 2 mL for vials up to 10 mg, 3 mL for
 * larger vials, so a 1 mL syringe always reads easily.
 */
function vial(slug: string, productName: string, mg: number, storeSlug: string, sku: string, image: string, storage: string[] = [LABEL_FIRST, AFTER_MIXING]): VialGuide {
  return { slug, productName, vialAmountMg: mg, standardDiluentMl: mg > 10 ? 3 : 2, alternativeDiluentMl: [], storeSlug, sku, storage, image };
}

/** Owner-approved live catalogue (store catalog-release.ts, psa-dusk-2026-11-04). */
export const VIAL_GUIDES: VialGuide[] = [
  vial('ggg-3-10mg', 'GGG-3', 10, 'rt3-reta', 'RTT-GGG-10', 'rt3.jpg', ['Before mixing: store the sealed powder vial at −20 °C.', AFTER_MIXING]),
  {
    ...vial('bpc-tb500-blend-10mg', 'BPC/TB-500 Blend', 10, 'bpc-tb500-blend', 'RTT-BTB-10', 'bpc.jpg'),
    blend: { components: [{ name: 'BPC-157', mg: 5 }, { name: 'TB-500', mg: 5 }] },
  },
  vial('tz-2-10mg', 'TZ-2', 10, 'tz2-tirz', 'RTT-TZ2-10', 'tz2.jpg'),
  vial('tesamorelin-5mg', 'Tesamorelin', 5, 'tesamorelin', 'RTT-TES-5', 'tesa.jpg'),
  vial('kpv-5mg', 'KPV', 5, 'kpv', 'PSA-KPV-5', 'kpv.jpg', ['Before mixing: keep the sealed vial in the fridge (2–8 °C).', AFTER_MIXING]),
  {
    ...vial('klow-80mg', 'KLOW', 80, 'klow80', 'RTT-KLW-80', 'klow.webp'),
    blend: { components: [{ name: 'GHK-Cu', mg: 50 }, { name: 'TB-500', mg: 10 }, { name: 'BPC-157', mg: 10 }, { name: 'KPV', mg: 10 }] },
  },
  vial('mots-c-10mg', 'MOTS-C', 10, 'mots-c', 'RTT-MTC-10', 'mots.jpg'),
  vial('ss-31-10mg', 'SS-31', 10, 'ss-31', 'PSA-SS31-10', 'ss31.jpg'),
  vial('ghk-cu-50mg', 'GHK-Cu', 50, 'ghk-cu-50mg', 'RTT-GHK-50', 'ghk.webp'),
  vial('selank-10mg', 'Selank', 10, 'selank', 'PSA-SLK-10', 'selank.jpg'),
  vial('semax-10mg', 'Semax', 10, 'semax', 'PSA-SMX-10', 'semax.jpg'),
  vial('epitalon-10mg', 'Epitalon', 10, 'epitalon', 'PSA-EPI-10', 'epitalon.jpg'),
  vial('pinealon-10mg', 'Pinealon', 10, 'pinealon', 'PSA-PIN-10', 'pinealon.jpg'),
];

export function findVialGuide(slug: string | undefined): VialGuide | undefined {
  return VIAL_GUIDES.find((guide) => guide.slug === slug);
}

export function vialGuideReorderUrl(guide: VialGuide, medium = 'vial_guide'): string {
  const params = new URLSearchParams({
    utm_source: 'psa_lifecycle',
    utm_medium: medium,
    utm_campaign: `reorder_${guide.storeSlug}`,
  });
  return `${STORE}/product/${guide.storeSlug}?${params}`;
}

export function vialGuideProductUrl(guide: VialGuide): string {
  return `${STORE}/product/${guide.storeSlug}`;
}

/** Rows of the reference table: syringe marking → volume → amount in the vial. */
export function vialGuideTable(vialAmountMg: number, diluentMl: number, unitsPerMl: 40 | 100) {
  const marks = unitsPerMl === 100
    ? [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100]
    : [2, 4, 6, 8, 10, 12, 16, 20, 24, 28, 32, 36, 40];
  const concentration = vialAmountMg / diluentMl;
  return marks
    .map((units) => {
      const volumeMl = units / unitsPerMl;
      return { units, volumeMl, amountMg: volumeMl * concentration };
    })
    .filter((row) => row.volumeMl <= diluentMl && row.amountMg <= vialAmountMg + 1e-9);
}
