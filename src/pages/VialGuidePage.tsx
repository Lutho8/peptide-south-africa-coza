import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, FlaskConical, ListChecks, ShoppingBag } from 'lucide-react';
import { AnimatedLogo } from '@/components/ui/AnimatedLogo';
import { SEOHead } from '@/components/seo/SEOHead';
import { ReconstitutionWizard } from '@/components/vialGuide/ReconstitutionWizard';
import { fmt } from '@/components/vialGuide/SyringeDiagram';
import { setTrackerEntry } from '@/lib/trackerEntry';
import {
  calculateMeasurement,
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

const WORK_OUT_STEP = 6;

function Guide({ guide }: { guide: VialGuide }) {
  const diluentMl = guide.standardDiluentMl;
  const [syringe, setSyringe] = useState<MeasurementSyringeType>('U-100');
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<MeasurementAmountUnit>('mg');
  const [step, setStep] = useState(0);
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
  const perCompound = (totalMg: number, decimals = 3) => components.map((c) => `${fmt((totalMg * c.mg) / guide.vialAmountMg, decimals)} mg ${c.name}`).join(' + ');
  const drawSummary = result
    ? components.length
      ? `This draw gives you ${perCompound(result.volumeMl * concentration)} (${fmt(result.volumeMl, 3)} mL).`
      : `This draw gives you ${fmt(result.volumeMl * concentration, 3)} mg of ${guide.productName} (${fmt(result.volumeMl, 3)} mL).`
    : null;
  const toolButton = (active: boolean) => `min-h-11 rounded-xl border px-3 text-sm font-semibold ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`;

  const calculator = (
    <div className="space-y-4">
      {components.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">Your plan is written in</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {components.map((c) => (
              <button key={c.name} type="button" aria-pressed={basis === c.name} onClick={() => setBasis(c.name)} className={toolButton(basis === c.name)}>{c.name}</button>
            ))}
          </div>
        </fieldset>
      )}
      <label className="block text-sm font-semibold" htmlFor="amount">{basisComponent ? `Amount of ${basisComponent.name} on your plan` : 'Amount on your plan'}</label>
      <div className="flex gap-2">
        <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 0.5"
          className="min-h-12 w-full rounded-xl border border-border bg-background px-3 text-lg" />
        {(['mg', 'mcg'] as const).map((u) => (
          <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className={toolButton(unit === u)}>{u}</button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">1 mg = 1000 mcg. Check which one your plan uses.</p>
      {result ? (
        <div className="rounded-2xl bg-teal-50 p-4 text-teal-950" aria-live="polite">
          <p className="text-sm">Draw to</p>
          <p className="text-3xl font-bold">{fmt(result.syringeUnits, 1)} units</p>
          <p className="text-sm">on a {syringe} syringe, which is {fmt(result.volumeMl, 3)} mL.</p>
          {components.length > 0 && <p className="mt-2 text-sm">That draw contains {perCompound(result.volumeMl * concentration)}.</p>}
          {!result.fitsSelectedBarrel && <p className="mt-2 text-sm font-semibold">This is more than one 1 mL syringe holds.</p>}
        </div>
      ) : amount.trim() !== '' ? (
        <p className="text-sm font-semibold text-destructive" aria-live="polite">Enter an amount above zero and no more than {basisMaxMg} mg{basisComponent ? ` of ${basisComponent.name}` : ''}.</p>
      ) : null}
    </div>
  );

  const finish = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Link to="/" onClick={() => setTrackerEntry('stack')} className="rounded-2xl border border-border p-4 hover:border-primary">
        <p className="font-semibold">Record your plan</p>
        <p className="mt-1 text-sm text-muted-foreground">Save it in the PSA Tracker and get reminders.</p>
        <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">Open the tracker <ArrowRight className="h-4 w-4" /></span>
      </Link>
      <a href={vialGuideReorderUrl(guide)} className="rounded-2xl border border-border p-4 hover:border-primary">
        <p className="font-semibold">Running low?</p>
        <p className="mt-1 text-sm text-muted-foreground">Reorder {guide.productName} {guide.vialAmountMg} mg.</p>
        <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary"><ShoppingBag className="h-4 w-4" /> Reorder</span>
      </a>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${title} | Peptide South Africa`}
        description={`Step-by-step mixing and measuring guide for the ${guide.productName} ${guide.vialAmountMg} mg vial from Peptide South Africa.`}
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

      <main className="container mx-auto max-w-3xl space-y-6 px-4 py-6">
        <section className="rounded-3xl bg-sa-navy p-6 text-white shadow-lg">
          <p className="text-sm font-semibold text-teal-200">Your vial guide from Peptide South Africa</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-white/85">
            First time? Follow the steps below one at a time. It takes about 10 minutes, and every step tells you exactly what to do.
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Vial', components.length ? components.map((c) => `${c.mg} mg ${c.name}`).join(' + ') : `${guide.vialAmountMg} mg`],
              ['Water to add', `${fmt(diluentMl)} mL`],
              ['Strength once mixed', components.length ? `${components.map((c) => fmt((concentration * c.mg) / guide.vialAmountMg)).join(' + ')} mg/mL` : `${fmt(concentration)} mg/mL`],
              [`10 units (${syringe})`, components.length ? `${components.map((c) => fmt((tenUnitsMg * c.mg) / guide.vialAmountMg, 3)).join(' + ')} mg` : `${fmt(tenUnitsMg)} mg`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white/10 p-3">
                <dt className="text-xs text-white/70">{label}</dt>
                <dd className="mt-1 text-lg font-bold leading-tight">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#step-by-step" onClick={() => setStep(0)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-teal-400 px-4 text-sm font-bold text-sa-navy">
              <ListChecks className="h-5 w-5" /> First time: start step by step
            </a>
            <a href="#step-by-step" onClick={() => setStep(WORK_OUT_STEP)} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/40 px-4 text-sm font-semibold">
              Already mixed? Work out a draw
            </a>
          </div>
        </section>

        {guide.blend && (
          <p className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            This vial holds {components.map((c) => `${c.mg} mg ${c.name}`).join(' and ')} ({guide.vialAmountMg} mg in total), mixed together. Every draw gives you both, in the same {components.map((c) => c.mg).join(':')} ratio.
          </p>
        )}

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4">
          <div>
            <p className="text-sm font-semibold">Which syringe do you have?</p>
            <p className="text-xs text-muted-foreground">It’s printed on the packet. Most insulin syringes are U-100.</p>
          </div>
          <div className="flex gap-2">
            {(['U-100', 'U-40'] as const).map((type) => (
              <button key={type} type="button" aria-pressed={syringe === type} onClick={() => setSyringe(type)} className={toolButton(syringe === type)}>{type}</button>
            ))}
          </div>
        </section>

        <ReconstitutionWizard
          guide={guide}
          diluentMl={diluentMl}
          syringe={syringe}
          result={result}
          drawSummary={drawSummary}
          calculator={calculator}
          finish={finish}
          step={step}
          onStepChange={setStep}
        />

        <section aria-labelledby="reference" className="space-y-4">
          <h2 id="reference" className="flex items-center gap-2 text-xl font-bold"><BookOpen className="h-5 w-5 text-primary" /> Quick reference</h2>
          <p className="text-sm text-muted-foreground">{guide.vialAmountMg} mg mixed with {fmt(diluentMl)} mL of water gives {fmt(concentration)} mg in every 1 mL.</p>
          <table className="w-full overflow-hidden rounded-2xl border border-border text-sm">
            <caption className="py-2 text-left text-sm font-semibold">Reference table: {guide.vialAmountMg} mg in {fmt(diluentMl)} mL, {syringe} syringe</caption>
            <thead className="bg-sa-navy text-white">
              <tr>
                <th className="p-2 text-left">Units</th><th className="p-2 text-left">Volume</th>
                {components.length > 0 ? components.map((c) => <th key={c.name} className="p-2 text-left">{c.name}</th>) : <th className="p-2 text-left">Amount of {guide.productName}</th>}
              </tr>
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
          <div className="rounded-2xl border border-border p-4">
            <h3 className="font-semibold">Storage</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {guide.storage.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl border border-border p-4">
            <h3 className="font-semibold">Common mistakes</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>Shaking the vial instead of swirling it gently.</li>
              <li>Squirting the water straight onto the powder.</li>
              <li>Adding a different amount of water than {fmt(diluentMl)} mL. Every number on this page would then be wrong.</li>
              <li>Mixing up mg and mcg (1 mg = 1000 mcg), or units and mL.</li>
              <li>Using a U-40 syringe with U-100 numbers, or the other way round.</li>
              <li>Reusing a needle or syringe.</li>
            </ul>
          </div>
          <a href={vialGuideProductUrl(guide)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            <FlaskConical className="h-4 w-4" /> Product details and lab report
          </a>
          {finish}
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
