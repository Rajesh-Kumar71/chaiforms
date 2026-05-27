import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Separator } from "~/components/ui/separator";
import {
  ArrowRight,
  FileText,
  Link2,
  BarChart3,
  Shield,
  Zap,
  Globe,
} from "lucide-react";

export const metadata: Metadata = {
  title: "ChaiForms — Build and share forms",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* navbar */}
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <span className="font-semibold tracking-tight">ChaiForms</span>

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <Link href="/explore" className="hover:text-foreground transition-colors">
              Explore
            </Link>
            <Link href="/pricing" className="hover:text-foreground transition-colors">
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/auth/login">Log in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/auth/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="max-w-5xl mx-auto px-4 py-24 text-center">
        <Badge variant="secondary" className="mb-6">
          Open source · Free to use
        </Badge>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-tight mb-6">
          Build forms.
          <br />
          Share a link.
          <br />
          Collect responses.
        </h1>

        <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10">
          ChaiForms lets you create dynamic forms in minutes, publish them with
          a shareable link, and view responses with built-in analytics. No login
          needed for respondents.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button size="lg" asChild>
            <Link href="/auth/register">
              Start for free <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/explore">Browse public forms</Link>
          </Button>
        </div>

        {/* small trust line */}
        <p className="mt-8 text-sm text-muted-foreground">
          No credit card required · Free forever plan
        </p>
      </section>

      <Separator />

      {/* features */}
      <section className="max-w-5xl mx-auto px-4 py-20">
        <h2 className="text-2xl font-semibold text-center mb-12">
          Everything you need to collect responses
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            {
              icon: Zap,
              title: "Drag and drop builder",
              desc: "Add and reorder fields with a simple drag and drop interface. No coding needed.",
            },
            {
              icon: Link2,
              title: "Shareable links",
              desc: "Every form gets a unique link. Share it anywhere. Respondents do not need an account.",
            },
            {
              icon: BarChart3,
              title: "Response analytics",
              desc: "See response trends over time and breakdowns for select and rating fields.",
            },
            {
              icon: FileText,
              title: "9 field types",
              desc: "Short text, long text, email, number, single select, multi select, checkbox, rating and date.",
            },
            {
              icon: Shield,
              title: "Rate limited",
              desc: "Public form submissions are rate limited per IP using Redis. Prevents spam and abuse.",
            },
            {
              icon: Globe,
              title: "Public or unlisted",
              desc: "Make forms public to appear on the explore page or keep them unlisted and share privately.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="space-y-2">
              <div className="w-8 h-8 rounded-md border flex items-center justify-center">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="font-medium">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Separator />

      {/* field types strip */}
      <section className="max-w-5xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground mb-6">Supported field types</p>
        <div className="flex flex-wrap justify-center gap-2">
          {[
            "Short Text",
            "Long Text",
            "Email",
            "Number",
            "Single Select",
            "Multi Select",
            "Checkbox",
            "Rating",
            "Date",
            "Dropdown",
          ].map((t) => (
            <Badge key={t} variant="outline">
              {t}
            </Badge>
          ))}
        </div>
      </section>

      <Separator />

      {/* cta */}
      <section className="max-w-5xl mx-auto px-4 py-24 text-center">
        <h2 className="text-3xl font-semibold mb-4">
          Ready to build your first form?
        </h2>
        <p className="text-muted-foreground mb-8">
          Takes about two minutes to get started.
        </p>
        <Button size="lg" asChild>
          <Link href="/auth/register">
            Create a free account <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </section>

      {/* footer */}
      <footer className="border-t">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between text-sm text-muted-foreground">
          <span>ChaiForms</span>
          <div className="flex gap-4">
            <Link href="/explore" className="hover:text-foreground transition-colors">
              Explore
            </Link>
            <Link href="/pricing" className="hover:text-foreground transition-colors">
              Pricing
            </Link>
            <Link href="/auth/login" className="hover:text-foreground transition-colors">
              Log in
            </Link>
          </div>
        </div>
      </footer>

    </div>
  );
}