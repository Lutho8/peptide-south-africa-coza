import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Droplets, FlaskConical, Refrigerator, ShoppingBag, Syringe } from 'lucide-react';
import { AnimatedLogo } from '@/components/ui/AnimatedLogo';
import { SEOHead } from '@/components/seo/SEOHead';
import { setTrackerEntry } from '@/lib/trackerEntry';
import {
  calculateMeasurement,
  formatMeasurementNumber,
  type MeasurementAmountUnit,
  type MeasurementSyringeType,
} from '@/lib/measurementMath';
import {
  findVialGuide,
  vialGuideProductUrl,
  vialGuideReorderUrl,
  vialGuideTable,
  type VialGuide,
} from '@/data/vialGuides';
import NotFound from './NotFound';

const fmt = (value: number, decimals = 2) => formatMeasurementNumber(value, decimals);

function SyringeDiagram({ units, unitsPerMl }: { units: number | null; unitsPerMl: 40 | 100 }) {
  const top = 24;
  const height = 300;
  const fill = units == null ? 0 : Math.min(units / unitsPerMl, 1) * height;
  const step = unitsPerMl === 100 ? 10 : 4;
  const marks = Array.from({ length: unitsPerMl / step + 1 }, (_, i) => i * step);
  return (
    <svg viewBox="0 0 150 360" role="img" aria-label={units == null ? `${unitsPerMl}-unit syringe` : `Syringe filled to ${fmt(units, 1)} units`} className="h-72 w-auto">
      <rect x="44" y="4" width="36" height="20" rx="4" fill="#f97316" />
      <rect x="40" y={top} width="44" height={height} rx="6" fill="#f8fafc" stroke="#0f2f4a" strokeWidth="2" />
      {fill > 0 && <rect x="42" y={top + 1} width="40" height={fill} rx="4" fill="#14b8a6" opacity="0.35" />}
      {fill > 0 && <line x1="36" x2="88" y1={top + fill} y2={top + fill} stroke="#0f766e" strokeWidth="4" />}
      {marks.map((mark) => {
        const y = top + (mark / unitsPerMl) * height;
        return (
          <g key={mark}>
            <line x1="40" x2="56" y1={y} y2={y} stroke="#0f2f4a" strokeWidth="1.5" />
            {mark > 0 && <text x="94" y={y + 4} fontSize="13" fontWeight="700" fill="#0f2f4a">{mark}</text>}
          </g>
        );
      })}
      <rect x="54" y={top + height} width="16" height="16" fill="#cbd5e1" />
      <rect x="34" y={top + height + 16} width="56" height="8" rx="3" fill="#94a3b8" />
      <text x="62" y="356" textAnchor="middle" fontSize="11" fill="#475569">U-{unitsPerMl}</text>
    </svg>
  );
}

function Guide({ guide }: { guide: VialGuide }) {
  const diluentOptions = [guide.standardDiluentMl, ...guide.alternativeDiluentMl];
  const [diluentMl, setDiluentMl] = useState(guide.standardDiluentMl);
  const [syringe, setSyringe] = useState<MeasurementSyringeType>('U-100');
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<MeasurementAmountUnit>('mg');
  const components = guide.blend?.components ?? [];
  const [basis, setBasis] = useState<string>(components[0]?.name ?? guide.productName);
  const basisComponent = components.find((c) => c.name === basis);
  const basisMaxMg = basisComponent?.mg ?? guide.vialAmountMg;
  const basisToTotal = guide.vialAmountMg / basisMaxMg;
  const unitsPerMl = syringe === 'U-40' ? 40 : 100;
  const concentration = guide.vialAmountMg / diluentMl;
  const tenUnitsMg = (10 / unitsPerMl) * concentration;
  const table = useMemo(() => vialGuideTable(guide.vialAmountMg, diluentMl, unitsPerMl), [guide.vialAmountMg, diluentMl, unitsPerMl]);
  const entered = Number(amount.replace(',', '.'));
  const result = amount.trim() === '' ? null : calculateMeasurement({
    vialAmountMg: guide.vialAmountMg,
    diluentMl,
    enteredAmount: entered * basisToTotal,
    enteredUnit: unit,
    syringeType: syringe,
    barrelCapacityMl: 1,
  });
  const title = `${guide.productName} ${guide.vialAmountMg} mg vial guide`;
  const share = (totalMg: number) => components.map((c) => `${fmt((totalMg * c.mg) / guide.vialAmountMg, 3)} mg ${c.name}`).join(' + ');

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${title} | Peptide South Africa`}
        description={`Mixing and measuring maths for the ${guide.productName} ${guide.vialAmountMg} mg vial from Peptide South Africa.`}
        canonical={`https://peptide-south-africa.co.za/vial-guide/${guide.slug}`}
      />
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/92 backdrop-blur-xl">
        <div className="container mx-auto flex min-h-16 max-w-3xl items-center justify-between gap-4 px-4">
          <AnimatedLogo size="md" showText />
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-secondary">
            <ArrowLeft className="h-4 w-4" /> Tracker
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl space-y-8 px-4 py-8">
        <section className="rounded-3xl bg-sa-navy p-6 text-white shadow-lg">
          <p className="text-sm font-semibold text-teal-200">Your vial guide from Peptide South Africa</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            How to mix this vial and what to draw on your syringe. Check every measurement against your syringe's printed markings.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Vial', `${guide.vialAmountMg} mg`],
              ['Bacteriostatic water', `${fmt(diluentMl)} mL`],
              ['Concentration', components.length ? `${components.map((c) => fmt((concentration * c.mg) / guide.vialAmountMg)).join(' + ')} mg/mL` : `${fmt(concentration)} mg/mL`],
              [`10 units (${syringe})`, components.length ? `${components.map((c) => fmt((tenUnitsMg * c.mg) / guide.vialAmountMg, 3)).join(' + ')} mg` : `${fmt(tenUnitsMg)} mg`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white/10 p-3">
                <dt className="text-xs text-white/70">{label}</dt>
                <dd className="mt-1 text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {guide.blend && (
          <p className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            This vial holds {components.map((c) => `${c.mg} mg ${c.name}`).join(' and ')} ({guide.vialAmountMg} mg in total), mixed together. Every draw gives you both, in the same {components.map((c) => c.mg).join(':')} ratio.
          </p>
        )}

        <section className="flex flex-wrap gap-6 rounded-2xl border border-border p-4">
          {diluentOptions.length > 1 && <fieldset>
            <legend className="text-sm font-semibold">Water added</legend>
            <div className="mt-2 flex gap-2">
              {diluentOptions.map((ml) => (
                <button key={ml} type="button" aria-pressed={diluentMl === ml} onClick={() => setDiluentMl(ml)}
                  className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${diluentMl === ml ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>
                  {fmt(ml)} mL{ml === guide.standardDiluentMl ? ' (PSA standard)' : ''}
                </button>
              ))}
            </div>
          </fieldset>}
          <fieldset>
            <legend className="text-sm font-semibold">Your syringe</legend>
            <div className="mt-2 flex gap-2">
              {(['U-100', 'U-40'] as const).map((type) => (
                <button key={type} type="button" aria-pressed={syringe === type} onClick={() => setSyringe(type)}
                  className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${syringe === type ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>
                  {type}
                </button>
              ))}
            </div>
          </fieldset>
        </section>

        <section aria-labelledby="mix">
          <h2 id="mix" className="flex items-center gap-2 text-xl font-bold"><Droplets className="h-5 w-5 text-primary" /> 1. Mix the vial</h2>
          <ol className="mt-4 space-y-3">
            {[
              'Wash your hands. Let the vial and the water reach room temperature.',
              'Wipe both rubber stoppers with an alcohol swab and let them dry.',
              `With a new sterile syringe, draw ${fmt(diluentMl)} mL of bacteriostatic water.`,
              'Push the needle into the vial and let the water run slowly down the inside wall, not straight onto the powder.',
              'Swirl or roll the vial gently until the liquid is clear. Do not shake it.',
              'Write today’s date on the label and put the vial in the fridge.',
            ].map((step, index) => (
              <li key={step} className="flex gap-3 rounded-2xl border border-border p-4 text-sm leading-relaxed">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted-foreground">You now have {guide.vialAmountMg} mg in {fmt(diluentMl)} mL, which is {fmt(concentration)} mg in every 1 mL.</p>
        </section>

        <section aria-labelledby="draw">
          <h2 id="draw" className="flex items-center gap-2 text-xl font-bold"><Syringe className="h-5 w-5 text-primary" /> 2. Work out your draw</h2>
          <div className="mt-4 grid gap-6 rounded-2xl border border-border p-4 sm:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              {components.length > 0 && (
                <fieldset>
                  <legend className="text-sm font-semibold">Your plan is written in</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {components.map((c) => (
                      <button key={c.name} type="button" aria-pressed={basis === c.name} onClick={() => setBasis(c.name)}
                        className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${basis === c.name ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{c.name}</button>
                    ))}
                  </div>
                </fieldset>
              )}
              <label className="block text-sm font-semibold" htmlFor="amount">{basisComponent ? `Amount of ${basisComponent.name} on your plan` : 'Amount on your plan'}</label>
              <div className="flex gap-2">
                <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 0.5"
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-base" />
                {(['mg', 'mcg'] as const).map((u) => (
                  <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}
                    className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${unit === u ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{u}</button>
                ))}
              </div>
              {result ? (
                <div className="rounded-2xl bg-teal-50 p-4 text-teal-950" aria-live="polite">
                  <p className="text-sm">Draw to</p>
                  <p className="text-3xl font-bold">{fmt(result.syringeUnits, 1)} units</p>
                  <p className="text-sm">on a {syringe} syringe, which is {fmt(result.volumeMl, 3)} mL.</p>
                  {components.length > 0 && <p className="mt-2 text-sm">That draw contains {share((result.volumeMl) * concentration)}.</p>}
                  {!result.fitsSelectedBarrel && <p className="mt-2 text-sm font-semibold">This is more than one 1 mL syringe holds.</p>}
                </div>
              ) : amount.trim() !== '' ? (
                <p className="text-sm font-semibold text-destructive" aria-live="polite">Enter an amount above zero and no more than {basisMaxMg} mg{basisComponent ? ` of ${basisComponent.name}` : ''}.</p>
              ) : (
                <p className="text-sm text-muted-foreground">Enter the amount you’ve planned, and the page shows where to draw to.</p>
              )}
            </div>
            <SyringeDiagram units={result?.syringeUnits ?? null} unitsPerMl={unitsPerMl} />
          </div>

          <table className="mt-4 w-full overflow-hidden rounded-2xl border border-border text-sm">
            <caption className="py-2 text-left text-sm font-semibold">Reference table: {guide.vialAmountMg} mg in {fmt(diluentMl)} mL, {syringe} syringe</caption>
            <thead className="bg-sa-navy text-white">
              <tr><th className="p-2 text-left">Units</th><th className="p-2 text-left">Volume</th>{components.length > 0 ? components.map((c) => <th key={c.name} className="p-2 text-left">{c.name}</th>) : <th className="p-2 text-left">Amount of {guide.productName}</th>}</tr>
            </thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.units} className="border-t border-border odd:bg-muted/40">
                  <td className="p-2 font-semibold">{row.units}</td>
                  <td className="p-2">{fmt(row.volumeMl, 3)} mL</td>
                  {components.length > 0
                    ? components.map((c) => <td key={c.name} className="p-2">{fmt((row.amountMg * c.mg) / guide.vialAmountMg, 3)} mg</td>)
                    : <td className="p-2">{fmt(row.amountMg, 3)} mg</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="store" className="space-y-3">
          <h2 id="store" className="flex items-center gap-2 text-xl font-bold"><Refrigerator className="h-5 w-5 text-primary" /> 3. Store it</h2>
          <ul className="space-y-2 text-sm">
            {guide.storage.map((line) => <li key={line} className="rounded-2xl border border-border p-3">{line}</li>)}
          </ul>
          <a href={vialGuideProductUrl(guide)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            <FlaskConical className="h-4 w-4" /> Product details and lab report
          </a>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Link to="/" onClick={() => setTrackerEntry('stack')}
            className="rounded-2xl border border-border p-4 hover:border-primary">
            <p className="font-semibold">Record your plan</p>
            <p className="mt-1 text-sm text-muted-foreground">Save it in the PSA Tracker and get reminders.</p>
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">Open the tracker <ArrowRight className="h-4 w-4" /></span>
          </Link>
          <a href={vialGuideReorderUrl(guide)} className="rounded-2xl border border-border p-4 hover:border-primary">
            <p className="font-semibold">Running low?</p>
            <p className="mt-1 text-sm text-muted-foreground">Reorder {guide.productName} {guide.vialAmountMg} mg.</p>
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary"><ShoppingBag className="h-4 w-4" /> Reorder</span>
          </a>
        </section>

        <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          Peptide South Africa supplies these products for research use. This page gives measuring maths only. It does not set an amount or schedule. Questions? Reply to your order email or WhatsApp message.
        </p>
      </main>
    </div>
  );
}

export default function VialGuidePage() {
  const { slug } = useParams();
  const guide = findVialGuide(slug);
  if (!guide) return <NotFound />;
  return <Guide guide={guide} />;
}
