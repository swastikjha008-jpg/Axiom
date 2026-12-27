import Link from "next/link";
import { ArrowDown, ArrowUpRight, AudioLines, BookOpenText, GitFork, LibraryBig } from "lucide-react";
import { Brand } from "@/components/brand";
import { AboutAxiom } from "@/components/landing/about";
import { ProductPreview } from "@/components/landing/product-preview";
import { LaunchResearch } from "@/components/research/launch-research";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import "./landing.css";

const heroFeatures = [
  { icon: AudioLines, label: "Type or dictate" },
  { icon: BookOpenText, label: "Follow the sources" },
  { icon: GitFork, label: "Map the findings" },
  { icon: LibraryBig, label: "Save your reports" },
];

const navigation = [
  { href: "#product", label: "Product" },
  { href: "#about", label: "About" },
  { href: "/library", label: "Library" },
];

export default function LandingPage() {
  return (
    <div className="landing-page">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="site-container site-nav">
          <Brand />
          <nav aria-label="Main navigation">{navigation.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}</nav>
          <div className="nav-actions"><ThemeToggle /><Button asChild size="sm" variant="outline"><Link href="/research">Start research <ArrowUpRight size={15} /></Link></Button></div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="landing-masthead">
          <section className="hero site-container" aria-labelledby="landing-title">
            <h1 id="landing-title">Research beyond <em>answers.</em></h1>
            <p className="hero-description">Turn a question into a report you can check, with sources, a map of related ideas, and a record of each research step.</p>
            <ul className="hero-features" aria-label="Workspace features">
              {heroFeatures.map(({ icon: Icon, label }) => <li key={label}><Icon size={17} strokeWidth={1.75} />{label}</li>)}
            </ul>
            <div className="hero-actions">
              <Button asChild className="hero-primary"><a href="#start">Ask a question <ArrowUpRight size={16} /></a></Button>
              <a href="#about" className="hero-about-link">About Axiom <ArrowDown size={15} /></a>
            </div>
          </section>
          <ProductPreview />
        </div>

        <AboutAxiom />

        <section className="start-section" aria-labelledby="start-title">
          <div className="site-container start-panel">
            <div>
              <h2 id="start-title">What would you like to <em>understand?</em></h2>
              <p>Type a question or use your voice, then follow the evidence as Axiom builds your report.</p>
            </div>
            <LaunchResearch inputId="start" />
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-container footer-content">
          <Brand />
          <nav aria-label="Footer navigation">{navigation.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}<Link href="/settings">Settings</Link></nav>
          <ThemeToggle />
        </div>
      </footer>
    </div>
  );
}
