import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AnimatedLogo } from '@/components/ui/AnimatedLogo';
import { SEOHead } from '@/components/seo/SEOHead';
import { VIAL_GUIDES } from '@/data/vialGuides';

export default function VialGuidesIndexPage() {
  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Vial guides | Peptide South Africa"
        description="Step-by-step mixing and measuring guides for every Peptide South Africa vial."
        canonical="https://peptide-south-africa.co.za/vial-guides"
      />
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/92 backdrop-blur-xl">
        <div className="container mx-auto flex min-h-16 max-w-3xl items-center justify-between gap-4 px-4">
          <AnimatedLogo size="md" showText />
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-secondary">
            <ArrowLeft className="h-4 w-4" /> Tracker
          </Link>
        </div>
      </header>
      <main className="container mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight text-sa-navy">Vial guides</h1>
        <p className="mt-2 text-muted-foreground">Pick the vial you have. Each guide walks you through mixing and measuring, one step at a time.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {VIAL_GUIDES.map((guide) => (
            <li key={guide.slug}>
              <Link to={`/vial-guide/${guide.slug}`} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-3 hover:border-primary">
                <img src={`/vials/${guide.image}`} alt="" className="h-16 w-16 rounded-xl bg-white object-cover" loading="lazy" />
                <span>
                  <span className="block font-semibold text-sa-navy">{guide.productName}</span>
                  <span className="block text-sm text-muted-foreground">{guide.vialAmountMg} mg vial · {guide.standardDiluentMl} mL water</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
