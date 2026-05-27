"use client";

import Link from "next/link";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { Badge } from "~/components/ui/badge";
import { Separator } from "~/components/ui/separator";
import {
  FileText,
  BarChart3,
  Globe,
  Plus,
  ArrowRight,
} from "lucide-react";

export default function DashboardPage() {
  const { data: stats, isLoading } = trpc.analytics.getDashboardStats.useQuery(
    undefined
  );

  const { data: forms } = trpc.forms.list.useQuery(undefined);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your forms and responses at a glance
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/dashboard/forms/new">
            <Plus className="h-4 w-4 mr-2" />
            New Form
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Forms", value: stats?.totalForms ?? 0, icon: FileText },
          { label: "Published", value: stats?.publishedForms ?? 0, icon: Globe },
          { label: "Total Responses", value: stats?.totalResponses ?? 0, icon: BarChart3 },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-lg border bg-card p-5">
            <div className="flex items-center gap-2 text-muted-foreground mb-3">
              <Icon className="h-4 w-4" />
              <span className="text-sm">{label}</span>
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-3xl font-semibold">{value}</p>
            )}
          </div>
        ))}
      </div>

      {stats?.topForms && stats.topForms.length > 0 && (
        <div className="rounded-lg border bg-card">
          <div className="px-5 py-4 border-b">
            <h2 className="text-sm font-medium">Top forms by responses</h2>
          </div>
          <div className="divide-y">
            {stats.topForms.map((item) => (
              <div
                key={item.formId}
                className="flex items-center justify-between px-5 py-3"
              >
                <Link
                  href={`/dashboard/forms/${item.formId}/responses`}
                  className="text-sm hover:underline"
                >
                  {item.formTitle}
                </Link>
                <Badge variant="secondary">{item.count} responses</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      <Separator />

      {forms && forms.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Recent forms</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/forms">
                View all <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </Button>
          </div>

          <div className="rounded-lg border bg-card divide-y">
            {forms.slice(0, 5).map((form) => (
              <div
                key={form.id}
                className="flex items-center justify-between px-5 py-3"
              >
                <div>
                  <Link
                    href={`/dashboard/forms/${form.id}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {form.title}
                  </Link>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    /f/{form.slug}
                  </p>
                </div>
                <Badge
                  variant={form.status === "published" ? "default" : "secondary"}
                >
                  {form.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 rounded-lg border border-dashed">
          <FileText className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-medium mb-1">No forms yet</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Create your first form to start collecting responses.
          </p>
          <Button size="sm" asChild>
            <Link href="/dashboard/forms/new">
              <Plus className="h-4 w-4 mr-2" />
              Create form
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}