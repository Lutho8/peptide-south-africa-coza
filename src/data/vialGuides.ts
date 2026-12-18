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
  /** Shown when the vial contains more than one compound. */
  blend?: { components: { name: string; mg: number }[] };
}

const STORE = 'https://www.peptide-south-africa.com';

export const VIAL_GUIDES: VialGuide[] = [
  {
    slug: 'ggg-3-10mg',
    productName: 'GGG-3',
    vialAmountMg: 10,
    standardDiluentMl: 2,
    alternativeDiluentMl: [],
    storeSlug: 'rt3-reta',
    sku: 'RTT-GGG-10',
    storage: [
      'Before mixing: store the sealed powder vial at −20 °C.',
      'After mixing: keep it in the fridge.',
    ],
  },
  {
    slug: 'bpc-tb500-blend-10mg',
    productName: 'BPC/TB-500 Blend',
    vialAmountMg: 10,
    standardDiluentMl: 2,
    alternativeDiluentMl: [],
    storeSlug: 'bpc-tb500-blend',
    sku: 'RTT-BTB-10',
    storage: [
      'Before mixing: follow the storage instructions on the vial label.',
      'After mixing: keep it in the fridge.',
    ],
    blend: { components: [{ name: 'BPC-157', mg: 5 }, { name: 'TB-500', mg: 5 }] },
  },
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
