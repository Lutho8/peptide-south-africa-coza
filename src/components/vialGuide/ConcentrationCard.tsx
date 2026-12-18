import type { MeasurementSyringeType } from '@/lib/measurementMath';
import { vialGuideTable, type VialGuide } from '@/data/vialGuides';
import { fmt, SyringeDiagram } from './SyringeDiagram';

const CARD_MARKS_U100 = [5, 10, 15, 20, 25, 30, 40, 50];
const CARD_MARKS_U40 = [2, 4, 6, 8, 10, 12, 16, 20];

/**
 * PSA-branded concentration reference: vial, water, strength, a 10-unit example,
 * a units → volume → amount table, a syringe marked at 10 units and the product
 * photo. Measuring maths only — it never suggests an amount or schedule.
 */
export function ConcentrationCard({ guide, syringe = 'U-100', variant = 'page' }: { guide: VialGuide; syringe?: MeasurementSyringeType; variant?: 'page' | 'share' }) {
  const unitsPerMl = syringe === 'U-40' ? 40 : 100;
  const exampleUnits = unitsPerMl === 100 ? 10 : 4;
  const water = guide.standardDiluentMl;
  const concentration = guide.vialAmountMg / water;
  const components = guide.blend?.components ?? [];
  const marks = unitsPerMl === 100 ? CARD_MARKS_U100 : CARD_MARKS_U40;
  const rows = vialGuideTable(guide.vialAmountMg, water, unitsPerMl).filter((r) => marks.includes(r.units));
  const exampleMg = (exampleUnits / unitsPerMl) * concentration;
  const share = (mg: number, c: { mg: number }) => (mg * c.mg) / guide.vialAmountMg;
  const isShare = variant === 'share';

  const facts: [string, string, string][] = [
    ['Vial size', components.length ? components.map((c) => `${c.name} ${c.mg} mg`).join(' · ') : 'Total in the vial', `${guide.vialAmountMg} mg`],
    ['Bacteriostatic water', 'PSA standard mix', `${fmt(water)} mL`],
    ['Concentration', `${guide.vialAmountMg} mg ÷ ${fmt(water)} mL`, `${fmt(concentration)} mg/mL`],
    [`${exampleUnits} units`, `${fmt(exampleUnits / unitsPerMl, 3)} mL on a ${syringe} syringe`, components.length ? `${fmt(exampleMg, 2)} mg total` : `${fmt(exampleMg, 2)} mg`],
  ];

  return (
    <article
      aria-label={`${guide.productName} concentration reference`}
      className={`overflow-hidden rounded-3xl border border-[#082B57]/15 bg-[#FCF5EB] text-[#0F1B3D] ${isShare ? 'flex h-[1350px] w-[1080px] flex-col px-14 py-12' : 'p-5 sm:p-7'}`}
    >
      <header className="flex items-start justify-between gap-4 border-b-2 border-[#149F99] pb-4">
        <div>
          <p className={`font-semibold uppercase tracking-[0.18em] text-[#149F99] ${isShare ? 'text-xl' : 'text-xs'}`}>Peptide South Africa · Vial guide</p>
          <h2 className={`mt-1 font-extrabold leading-none tracking-tight text-[#082B57] ${isShare ? 'text-7xl' : 'text-4xl sm:text-5xl'}`}>{guide.productName}</h2>
          <p className={`mt-2 font-bold uppercase text-[#149F99] ${isShare ? 'text-3xl' : 'text-base'}`}>Concentration reference</p>
          <p className={`mt-1 font-semibold ${isShare ? 'text-2xl' : 'text-sm'}`}>{guide.vialAmountMg} mg vial / {fmt(water)} mL bacteriostatic water</p>
        </div>
        <img src={`/vials/${guide.image}`} alt={`${guide.productName} vial`} className={`shrink-0 rounded-2xl bg-white object-cover ${isShare ? 'h-56 w-56' : 'hidden h-28 w-28 sm:block'}`} />
      </header>

      <div className={`mt-5 grid gap-5 ${isShare ? 'flex-1 grid-cols-[1fr_auto]' : 'sm:grid-cols-[1fr_auto]'}`}>
        <div className="space-y-4">
          <ol className="space-y-2">
            {facts.map(([title, sub, value], i) => (
              <li key={title} className={`flex items-center gap-3 rounded-2xl border border-[#082B57]/10 bg-white ${isShare ? 'px-5 py-3.5' : 'p-3'} ${i === 3 ? 'ring-2 ring-[#149F99]/40' : ''}`}>
                <span className={`font-bold text-[#149F99] ${isShare ? 'text-2xl' : 'text-xs'}`}>{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1 border-l border-[#082B57]/10 pl-3">
                  <span className={`block font-bold uppercase ${isShare ? 'text-2xl' : 'text-sm'}`}>{title}</span>
                  <span className={`block text-[#0F1B3D]/65 ${isShare ? 'text-xl' : 'text-xs'}`}>{sub}</span>
                </span>
                <span className={`text-right font-extrabold text-[#082B57] ${isShare ? 'text-4xl' : 'text-lg'}`}>{value}</span>
              </li>
            ))}
          </ol>

          <div className="overflow-x-auto rounded-2xl border border-[#082B57]/10 bg-white">
            <table className={`w-full ${isShare ? 'text-2xl' : 'text-sm'}`}>
              <thead className="bg-[#082B57] text-white">
                <tr>
                  <th className="p-2 text-left font-bold">Units<span className="block text-[0.7em] font-normal opacity-75">{syringe}</span></th>
                  <th className="p-2 text-left font-bold">Volume<span className="block text-[0.7em] font-normal opacity-75">mL</span></th>
                  {components.length
                    ? components.map((c) => <th key={c.name} className="p-2 text-left font-bold">{c.name}<span className="block text-[0.7em] font-normal opacity-75">mg</span></th>)
                    : <th className="p-2 text-left font-bold">{guide.productName}<span className="block text-[0.7em] font-normal opacity-75">mg</span></th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.units} className={`border-t border-[#082B57]/10 ${row.units === exampleUnits ? 'bg-[#149F99]/10 font-bold text-[#082B57]' : ''}`}>
                    <td className={isShare ? 'px-2 py-1.5' : 'p-2'}>{row.units}</td>
                    <td className={isShare ? 'px-2 py-1.5' : 'p-2'}>{fmt(row.volumeMl, 2)}</td>
                    {components.length
                      ? components.map((c) => <td key={c.name} className="p-2">{fmt(share(row.amountMg, c), 2)}</td>)
                      : <td className={isShare ? 'px-2 py-1.5' : 'p-2'}>{fmt(row.amountMg, 2)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={`flex flex-col items-center justify-center ${isShare ? '[&_svg]:h-[640px]' : 'hidden sm:flex [&_svg]:h-80'}`}>
          <SyringeDiagram units={exampleUnits} unitsPerMl={unitsPerMl} />
          <p className={`mt-2 font-bold text-[#149F99] ${isShare ? 'text-3xl' : 'text-sm'}`}>◀ {exampleUnits} units</p>
        </div>
      </div>

      <footer className={`mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-[#082B57]/15 pt-3 text-[#0F1B3D]/70 ${isShare ? 'text-xl' : 'text-xs'}`}>
        <span>
          Step-by-step guide: <strong className="text-[#082B57]">peptide-south-africa.co.za/vial-guide/{guide.slug}</strong>
        </span>
        <span className="font-semibold uppercase tracking-wide">Measuring maths only · values rounded</span>
      </footer>
    </article>
  );
}
