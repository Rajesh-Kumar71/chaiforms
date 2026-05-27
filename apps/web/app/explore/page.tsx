"use client";

import { useState } from "react";
import Link from "next/link";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";
import { Separator } from "~/components/ui/separator";
import { ArrowRight, Globe, MessageSquare } from "lucide-react";

export default function ExplorePage() {
  const [offset, setOffset] = useState(0);
  const LIMIT = 12;

  const { data: forms, isLoading } = trpc.forms.listPublic.useQuery({
    limit: LIMIT,
    offset,
  });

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

      <div className="max-w-5xl mx-auto px-4 py-12">

        {/* page header */}
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <Badge variant="secondary">Public forms</Badge>
          </div>
          <h1 className="text-3xl font-semibold mb-2">Explore</h1>
          <p className="text-muted-foreground">
            Browse and fill public forms from the community.
          </p>
        </div>

        <Separator className="mb-10" />

        {/* forms grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-lg" />
            ))}
          </div>
        ) : !forms?.length ? (
          <div className="text-center py-24">
            <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-medium mb-1">No public forms yet</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Be the first to publish a public form.
            </p>
            <Button size="sm" asChild>
              <Link href="/auth/register">Create a form</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {forms.map((form) => (
                <Link
                  key={form.id}
                  href={`/f/${form.slug}`}
                  className="group rounded-lg border bg-card hover:shadow-sm transition-shadow"
                >
                  {/* top accent line */}
                  <div className="h-1 rounded-t-lg bg-foreground/10 group-hover:bg-foreground/20 transition-colors" />

                  <div className="p-5">
                    <h3 className="font-medium text-sm mb-2 group-hover:underline line-clamp-2">
                      {form.title}
                    </h3>

                    {form.description && (
                      <p className="text-xs text-muted-foreground mb-4 line-clamp-2">
                        {form.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-4">
                      <Badge variant="outline" className="text-xs">
                        Public
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 group-hover:text-foreground transition-colors">
                        Fill form
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* load more */}
            {forms.length === LIMIT && (
              <div className="text-center mt-10">
                <Button
                  variant="outline"
                  onClick={() => setOffset((o) => o + LIMIT)}
                >
                  Load more
                </Button>
              </div>
            )}
          </>
        )}

      </div>

      {/* footer */}
      <footer className="border-t mt-20">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between text-sm text-muted-foreground">
          <span>ChaiForms</span>
          <Link href="/auth/register" className="hover:text-foreground transition-colors">
            Create a form →
          </Link>
        </div>
      </footer>

    </div>
  );
}