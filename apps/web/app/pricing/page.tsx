import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Separator } from "~/components/ui/separator";
import { CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing",
};

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    description: "Good for personal projects and trying things out.",
    highlight: false,
    cta: "Get started free",
    href: "/auth/register",
    features: [
      "3 active forms",
      "100 responses per month",
      "All 9 field types",
      "Public and unlisted forms",
      "Basic analytics",
      "Shareable links",
      "Thank you pages",
    ],
  },
  {
    name: "Pro",
    price: "₹499",
    period: "per month",
    description: "For creators who need more power and no limits.",
    highlight: true,
    cta: "Start Pro trial",
    href: "/auth/register",
    features: [
      "Unlimited forms",
      "10,000 responses per month",
      "Custom form slugs",
      "Response limit and expiry",
      "Advanced analytics with charts",
      "CSV export",
      "Email notifications",
      "Form cloning",
      "Priority support",
    ],
  },
  {
    name: "Business",
    price: "₹1,999",
    period: "per month",
    description: "For teams and high volume data collection.",
    highlight: false,
    cta: "Contact us",
    href: "/auth/register",
    features: [
      "Everything in Pro",
      "Unlimited responses",
      "Team collaboration",
      "Webhook integrations",
      "Custom domain",
      "Bulk CSV exports",
      "Admin dashboard",
      "SLA support",
      "API access",
      "Dedicated onboarding",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">

      {/* navbar */}
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            ChaiForms
          </Link>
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

      <div className="max-w-5xl mx-auto px-4 py-20">

        {/* page header */}
        <div className="text-center mb-16">
          <Badge variant="secondary" className="mb-4">
            Simple pricing
          </Badge>
          <h1 className="text-4xl font-semibold mb-4">
            Plans for every creator
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Start free. Upgrade when you need more. No surprise charges.
          </p>
          <p className="text-xs text-muted-foreground mt-3 italic">
            Payment integration is not active — this is a demo pricing page.
          </p>
        </div>

        {/* plans grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-lg border p-7 flex flex-col ${
                plan.highlight
                  ? "border-foreground shadow-sm"
                  : "bg-card"
              }`}
            >
              {/* most popular badge */}
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge>Most popular</Badge>
                </div>
              )}

              {/* plan name and price */}
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-1">{plan.name}</h2>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">
                    /{plan.period}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {plan.description}
                </p>
              </div>

              {/* cta button */}
              <Button
                className="w-full mb-7"
                variant={plan.highlight ? "default" : "outline"}
                asChild
              >
                <Link href={plan.href}>{plan.cta}</Link>
              </Button>

              <Separator className="mb-6" />

              {/* feature list */}
              <ul className="space-y-3 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-foreground" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

            </div>
          ))}
        </div>

        {/* custom plan section */}
        <div className="mt-16 text-center p-8 rounded-lg border">
          <h3 className="font-semibold mb-2">Need something custom?</h3>
          <p className="text-sm text-muted-foreground mb-5">
            High volume API access, custom integrations or enterprise
            contracts? Let us know.
          </p>
          <Button variant="outline" asChild>
            <Link href="/auth/register">Get in touch</Link>
          </Button>
        </div>

      </div>

      {/* footer */}
      <footer className="border-t mt-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between text-sm text-muted-foreground">
          <span>ChaiForms</span>
          <Link
            href="/"
            className="hover:text-foreground transition-colors"
          >
            Back to home
          </Link>
        </div>
      </footer>

    </div>
  );
}