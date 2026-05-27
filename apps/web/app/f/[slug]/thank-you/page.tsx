"use client";

import { use } from "react";
import Link from "next/link";
import { Button } from "~/components/ui/button";
import { CheckCircle2 } from "lucide-react";

export default function ThankYouPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  return (
    <div className="min-h-screen bg-secondary/30 flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 rounded-full bg-background border flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <h1 className="text-2xl font-semibold mb-2">Response submitted</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Thanks for filling out the form. Your response has been recorded.
        </p>

        <div className="flex gap-3 justify-center">
          <Button variant="outline" asChild>
            <Link href={`/f/${slug}`}>Submit another</Link>
          </Button>
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
        </div>

        <p className="mt-10 text-xs text-muted-foreground">
          Powered by{" "}
          <Link href="/" className="hover:underline">
            ChaiForms
          </Link>
        </p>
      </div>
    </div>
  );
}