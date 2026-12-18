import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Calculator, Check, CircleAlert, Droplets, Hand, Lightbulb, PackageCheck, RotateCw, Tag, Target } from 'lucide-react';
import type { MeasurementSyringeType } from '@/lib/measurementMath';
import type { VialGuide } from '@/data/vialGuides';
import { fmt, SyringeDiagram } from './SyringeDiagram';

export interface DrawResult {
  syringeUnits: number;
  volumeMl: number;
  fitsSelectedBarrel: boolean;
}

interface WizardStep {
  id: string;
  title: string;
  icon: ReactNode;
  intro: string;
  actions?: string[];
  tip?: string;
  warning?: string;
  visual?: ReactNode;
  body?: ReactNode;
  canContinue?: boolean;
  blockedHint?: string;
}

interface WizardProps {
  guide: VialGuide;
  diluentMl: number;
  syringe: MeasurementSyringeType;
  result: DrawResult | null;
  drawSummary: string | null;
  calculator: ReactNode;
  finish: ReactNode;
  step: number;
  onStepChange: (step: number) => void;
}

type ClarityAnswer = 'clear' | 'cloudy' | null;

const storageKey = (slug: string) => `psa-vial-guide:${slug}`;

export function ReconstitutionWizard({ guide, diluentMl, syringe, result, drawSummary, calculator, finish, step, onStepChange }: WizardProps) {
  const unitsPerMl = syringe === 'U-40' ? 40 : 100;
  const fills = Math.ceil(diluentMl);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [clarity, setClarity] = useState<ClarityAnswer>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey(guide.slug)) ?? 'null');
      if (saved && typeof saved === 'object') {
        if (saved.ticked && typeof saved.ticked === 'object') setTicked(saved.ticked);
        if (saved.clarity === 'clear' || saved.clarity === 'cloudy') setClarity(saved.clarity);
        if (Number.isInteger(saved.step) && saved.step > 0) onStepChange(saved.step);
      }
    } catch {
      // Ignore unreadable saved progress.
    }
    // Restore once per vial; onStepChange is a stable state setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide.slug]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(guide.slug), JSON.stringify({ ticked, clarity, step }));
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }, [guide.slug, ticked, clarity, step]);

  const steps: WizardStep[] = [
    {
      id: 'ready',
      title: 'Get everything ready',
      icon: <PackageCheck className="h-6 w-6" />,
      intro: 'Put these on a clean, dry table before you start. Tick each one as you find it.',
      actions: [
        `Your ${guide.productName} ${guide.vialAmountMg} mg vial`,
        'A vial of bacteriostatic water',
        'Alcohol swabs (at least 3)',
        `A new sterile ${syringe} syringe to add the water`,
        'A second new syringe for measuring later',
        'A pen to date the label, and a sharps or hard plastic container for used needles',
      ],
      tip: `Check the syringe packet: this guide is set to ${syringe}. If yours says ${syringe === 'U-100' ? 'U-40' : 'U-100'}, switch it at the top of the page first.`,
    },
    {
      id: 'clean',
      title: 'Clean your hands and the vials',
      icon: <Hand className="h-6 w-6" />,
      intro: 'Clean hands and clean stoppers keep the mixed vial free from contamination.',
      actions: [
        'Wash your hands with soap for 20 seconds and dry them.',
        'Let both vials stand at room temperature for a few minutes.',
        'Flip the plastic caps off both vials.',
        'Wipe each rubber stopper with a fresh alcohol swab.',
        'Let the stoppers air-dry. Don’t blow on them.',
      ],
      warning: 'Once a stopper is wiped, don’t touch it with your fingers.',
    },
    {
      id: 'draw-water',
      title: `Draw ${fmt(diluentMl)} mL of water`,
      icon: <Droplets className="h-6 w-6" />,
      intro: fills > 1
        ? `Your ${syringe} syringe holds 1 mL (${unitsPerMl} units), so you will draw the water ${fills} times. Each full syringe is 1 mL.`
        : `Fill the syringe to the ${unitsPerMl}-unit line, which is 1 mL.`,
      visual: <SyringeDiagram units={unitsPerMl} unitsPerMl={unitsPerMl} />,
      actions: [
        `Pull the plunger back to the ${unitsPerMl} line to fill the syringe with air.`,
        'Push the needle through the stopper of the water vial and push the air in.',
        'Turn the water vial upside down, keeping the needle tip in the liquid.',
        `Pull the plunger slowly to the ${unitsPerMl} line. That is 1 mL.`,
        'Tap the syringe so air bubbles rise, then push them back into the vial.',
      ],
      tip: fills > 1 ? `You’ll add this 1 mL to your ${guide.productName} vial in the next step, then come back and repeat for the second 1 mL.` : undefined,
    },
    {
      id: 'add-water',
      title: `Add the water to your ${guide.productName} vial`,
      icon: <Droplets className="h-6 w-6" />,
      intro: 'Go slowly. Powder breaks down best when the water runs gently down the glass.',
      actions: [
        `Push the needle through the stopper of the ${guide.productName} vial at a slight angle.`,
        'Aim the needle at the inside wall of the glass, not at the powder.',
        'Push the plunger slowly so the water trickles down the side.',
        'If the vial pulls the plunger in by itself, that is normal. Let it, gently.',
        ...(fills > 1 ? [`Repeat the last step and this one until you have added ${fmt(diluentMl)} mL in total (${fills} full syringes).`] : []),
        'Pull the needle out and put the used syringe in your sharps container.',
      ],
      warning: `Total water in the vial: ${fmt(diluentMl)} mL. Every number in this guide depends on it.`,
    },
    {
      id: 'dissolve',
      title: 'Swirl until it’s clear',
      icon: <RotateCw className="h-6 w-6" />,
      intro: 'Swirl or roll the vial gently between your fingers. Do not shake it.',
      body: (
        <div className="space-y-3">
          <p className="text-sm font-semibold">Hold the vial up to the light. What do you see?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {([
              ['clear', 'Clear liquid, no bits'],
              ['cloudy', 'Still cloudy or has bits'],
            ] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={clarity === value} onClick={() => setClarity(value)}
                className={`min-h-12 rounded-xl border px-4 text-left text-sm font-semibold ${clarity === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>
                {label}
              </button>
            ))}
          </div>
          {clarity === 'cloudy' && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950" role="status">
              Let it stand for a few minutes, then swirl gently again. Some powders take up to 10–15 minutes. If it is still cloudy or has bits after that, don’t use it. Contact us with your order number.
            </p>
          )}
          {clarity === 'clear' && <p className="rounded-xl bg-teal-50 p-3 text-sm text-teal-950" role="status">Mixed. Your vial now holds {guide.vialAmountMg} mg in {fmt(diluentMl)} mL.</p>}
        </div>
      ),
      canContinue: clarity === 'clear',
      blockedHint: 'Choose “Clear liquid, no bits” to continue.',
    },
    {
      id: 'label',
      title: 'Label it and put it in the fridge',
      icon: <Tag className="h-6 w-6" />,
      intro: 'Write it down now so you never have to guess later.',
      actions: [
        'Write today’s date on the vial label.',
        `Write “${fmt(diluentMl)} mL” next to it so you remember how much water you added.`,
        'Put the vial in the fridge, standing up. Don’t freeze it.',
      ],
    },
    {
      id: 'work-out',
      title: 'Work out your draw',
      icon: <Calculator className="h-6 w-6" />,
      intro: 'Enter the amount on your plan. The guide converts it into the line to draw to on your syringe.',
      body: calculator,
      canContinue: result != null && result.fitsSelectedBarrel,
      blockedHint: result != null && !result.fitsSelectedBarrel ? 'That amount is more than one syringe holds. Check your plan.' : 'Enter your amount to continue.',
    },
    {
      id: 'measure',
      title: result ? `Draw to ${fmt(result.syringeUnits, 1)} units` : 'Draw your amount',
      icon: <Target className="h-6 w-6" />,
      intro: drawSummary ?? 'Use a new syringe every time you measure.',
      visual: <SyringeDiagram units={result?.syringeUnits ?? null} unitsPerMl={unitsPerMl} />,
      actions: [
        'Wipe the vial stopper with a fresh alcohol swab and let it dry.',
        result ? `Pull the plunger of a new syringe back to ${fmt(result.syringeUnits, 1)} units to fill it with air.` : 'Fill a new syringe with air to your number of units.',
        'Push the needle into the vial, push the air in, and turn the vial upside down.',
        'Pull the plunger slightly past your line.',
        'Tap the syringe so bubbles rise, and push them out back into the vial.',
        result ? `Push the plunger until the top of the black rubber sits exactly on the ${fmt(result.syringeUnits, 1)} line.` : 'Push the plunger until the top of the black rubber sits exactly on your line.',
      ],
      tip: 'Read the line where the flat top of the rubber plunger sits, not the pointed tip.',
    },
  ];

  const total = steps.length + 1;
  const isDone = step >= steps.length;
  const current = steps[Math.min(step, steps.length - 1)];
  const actionKey = (stepId: string, index: number) => `${stepId}:${index}`;
  const allTicked = (current.actions ?? []).every((_, i) => ticked[actionKey(current.id, i)]);
  const canContinue = (current.canContinue ?? true) && allTicked;
  const go = (next: number) => {
    onStepChange(Math.max(0, Math.min(next, steps.length)));
    if (typeof window !== 'undefined') document.getElementById('step-by-step')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="step-by-step" aria-labelledby="wizard-title" className="scroll-mt-20 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="wizard-title" className="text-xl font-bold">Step by step</h2>
        <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
          {isDone ? 'All done' : `Step ${step + 1} of ${steps.length}`}
        </p>
      </div>
      <ol className="mt-3 flex gap-1" aria-label="Progress">
        {Array.from({ length: total }, (_, i) => (
          <li key={i} className="flex-1">
            <button type="button" onClick={() => go(i)} aria-label={i < steps.length ? `Go to step ${i + 1}: ${steps[i].title}` : 'Go to finish'}
              aria-current={i === step ? 'step' : undefined}
              className={`block h-2.5 min-h-0 w-full rounded-full p-0 ${i < step ? 'bg-primary' : i === step ? 'bg-teal-400' : 'bg-muted'}`} />
          </li>
        ))}
      </ol>

      {isDone ? (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-800"><Check className="h-6 w-6" /></span>
            <h3 className="text-2xl font-bold">You’re all set</h3>
          </div>
          <dl className="grid gap-2 rounded-2xl bg-muted/50 p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Your vial</dt><dd className="font-semibold">{guide.vialAmountMg} mg in {fmt(diluentMl)} mL, in the fridge</dd></div>
            <div><dt className="text-muted-foreground">Your draw</dt><dd className="font-semibold">{result ? `${fmt(result.syringeUnits, 1)} units on a ${syringe} syringe` : 'Not worked out yet'}</dd></div>
          </dl>
          <p className="text-sm text-muted-foreground">Next time, you only need the last two steps: work out your draw, then measure. Your progress is saved on this phone.</p>
          {finish}
          <button type="button" onClick={() => { setTicked({}); setClarity(null); go(0); }} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-secondary">
            Start again with a new vial
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sa-navy text-white">{current.icon}</span>
            <div>
              <h3 className="text-2xl font-bold leading-tight">{current.title}</h3>
              <p className="mt-1 text-base leading-relaxed text-muted-foreground">{current.intro}</p>
            </div>
          </div>

          <div className={current.visual ? 'grid items-start gap-4 sm:grid-cols-[1fr_auto]' : ''}>
            <div className="space-y-3">
              {current.actions && (
                <ul className="space-y-2">
                  {current.actions.map((action, i) => {
                    const key = actionKey(current.id, i);
                    const done = !!ticked[key];
                    return (
                      <li key={key}>
                        <button type="button" role="checkbox" aria-checked={done} onClick={() => setTicked((t) => ({ ...t, [key]: !done }))}
                          className={`flex min-h-12 w-full items-start gap-3 rounded-2xl border p-3 text-left text-base leading-snug transition ${done ? 'border-teal-500 bg-teal-50 text-teal-950' : 'border-border hover:border-primary'}`}>
                          <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${done ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-400'}`}>
                            {done && <Check className="h-4 w-4" />}
                          </span>
                          <span><span className="mr-1 font-bold">{i + 1}.</span>{action}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {current.body}
            </div>
            {current.visual && <div className="order-first flex justify-center sm:order-last [&_svg]:h-48 sm:[&_svg]:h-72">{current.visual}</div>}
          </div>

          {current.warning && (
            <p className="flex gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><CircleAlert className="h-5 w-5 shrink-0" />{current.warning}</p>
          )}
          {current.tip && (
            <p className="flex gap-2 rounded-2xl bg-secondary p-3 text-sm"><Lightbulb className="h-5 w-5 shrink-0 text-primary" />{current.tip}</p>
          )}
        </div>
      )}

      {!isDone && (
        <div className="sticky bottom-0 -mx-4 mt-6 border-t border-border bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          {!canContinue && (
            <p className="mb-2 text-center text-xs text-muted-foreground">
              {!allTicked ? 'Tick each item when it’s done.' : current.blockedHint}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0}
              className="inline-flex min-h-12 items-center gap-1 rounded-xl border border-border px-4 text-sm font-semibold disabled:opacity-40">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" onClick={() => go(step + 1)} disabled={!canContinue}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">
              {step + 1 < steps.length ? `Next: ${steps[step + 1].title}` : 'Finish'} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
