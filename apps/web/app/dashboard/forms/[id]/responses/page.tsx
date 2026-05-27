"use client";

import { use, useState } from "react";
import Link from "next/link";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { ArrowLeft, Download, MessageSquare, BarChart2 } from "lucide-react";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";

export default function ResponsesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;

  const { data: formData } = trpc.forms.getById.useQuery({ id });

  const { data: responseData, isLoading: responsesLoading } =
    trpc.responses.list.useQuery({
      formId: id,
      limit: LIMIT,
      offset,
    });

  const { data: analytics, isLoading: analyticsLoading } =
    trpc.analytics.getFormAnalytics.useQuery({ formId: id });

  const exportQuery = trpc.responses.exportCsv.useQuery(
    { formId: id },
    { enabled: false }
  );

  async function handleExport() {
    const result = await exportQuery.refetch();
    if (result.data) {
      const blob = new Blob([result.data.csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.data.filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    }
  }

  const form = formData?.form;
  const fields = formData?.fields ?? [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/dashboard/forms/${id}`}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Edit
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-semibold">
              {form?.title ?? "Responses"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {responseData?.total ?? 0} total responses
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={exportQuery.isFetching}
        >
          <Download className="h-4 w-4 mr-1" />
          Export CSV
        </Button>
      </div>

      <Tabs defaultValue="responses">
        <TabsList>
          <TabsTrigger value="responses" className="gap-2">
            <MessageSquare className="h-3.5 w-3.5" />
            Responses
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart2 className="h-3.5 w-3.5" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="responses" className="mt-4 space-y-3">
          {responsesLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))
          ) : !responseData?.responses.length ? (
            <div className="text-center py-16 rounded-lg border border-dashed">
              <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                No responses yet. Share your form to start collecting.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border bg-card divide-y">
                {responseData.responses.map((resp, idx) => (
                  <div key={resp.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs font-medium shrink-0">
                      {offset + idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {resp.respondentEmail ?? "Anonymous"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {resp.submittedAt
                          ? new Date(resp.submittedAt).toLocaleString()
                          : "—"}
                      </p>
                    </div>

                    <p className="text-xs text-muted-foreground font-mono shrink-0">
                      #{resp.id.slice(0, 8)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - LIMIT))}
                >
                  Previous
                </Button>
                <p className="text-sm text-muted-foreground">
                  {offset + 1}–{Math.min(offset + LIMIT, responseData.total)} of{" "}
                  {responseData.total}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={offset + LIMIT >= responseData.total}
                  onClick={() => setOffset(offset + LIMIT)}
                >
                  Next
                </Button>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="mt-4 space-y-6">
          {analyticsLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-48 rounded-lg" />
              <Skeleton className="h-48 rounded-lg" />
            </div>
          ) : !analytics ? null : (
            <>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: "Total responses", value: analytics.totalResponses },
                  { label: "Active days (30d)", value: analytics.trend.length },
                  { label: "Form fields", value: fields.length },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-lg border bg-card p-4 text-center">
                    <p className="text-2xl font-semibold">{value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{label}</p>
                  </div>
                ))}
              </div>

              {analytics.trend.length > 0 && (
                <div className="rounded-lg border bg-card p-5">
                  <h3 className="text-sm font-medium mb-4">
                    Response trend — last 30 days
                  </h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={analytics.trend}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-border"
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(d) =>
                          new Date(d).toLocaleDateString("en", {
                            month: "short",
                            day: "numeric",
                          })
                        }
                      />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip
                        labelFormatter={(d) => new Date(d).toLocaleDateString()}
                      />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="currentColor"
                        strokeWidth={2}
                        dot={false}
                        className="text-foreground"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {Object.entries(analytics.fieldBreakdowns).map(
                ([fieldId, { label, data: breakdownData }]) => (
                  <div key={fieldId} className="rounded-lg border bg-card p-5">
                    <h3 className="text-sm font-medium mb-4">{label}</h3>
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart data={breakdownData} layout="vertical">
                        <XAxis
                          type="number"
                          tick={{ fontSize: 11 }}
                          allowDecimals={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="value"
                          tick={{ fontSize: 11 }}
                          width={100}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          fill="currentColor"
                          className="text-foreground"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )
              )}

              {Object.keys(analytics.fieldBreakdowns).length === 0 &&
                analytics.totalResponses > 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    Add select, dropdown, rating or checkbox fields to see
                    breakdowns here.
                  </div>
                )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}