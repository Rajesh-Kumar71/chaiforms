"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Globe, Lock } from "lucide-react";

const schema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  visibility: z.enum(["public", "unlisted"]),
  slug: z
    .string()
    .regex(
      /^[a-z0-9-]*$/,
      "Only lowercase letters, numbers and hyphens allowed"
    )
    .optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewFormPage() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      visibility: "unlisted",
    },
  });

  const createMutation = trpc.forms.create.useMutation({
    onSuccess: (form) => {
      toast.success("Form created. Now add some fields.");
      router.push(`/dashboard/forms/${form.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  function onSubmit(data: FormData) {
    createMutation.mutate({
      title: data.title,
      description: data.description,
      visibility: data.visibility,
      slug: data.slug || undefined,
    });
  }

  const visibility = watch("visibility");

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/forms">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold">New Form</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-lg border bg-card p-6 space-y-5">
          <div className="space-y-1">
            <Label htmlFor="title">Form title *</Label>
            <Input
              id="title"
              placeholder="e.g. Customer Feedback Survey"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="description">
              Description{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Textarea
              id="description"
              placeholder="What is this form about?"
              rows={3}
              {...register("description")}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="slug">
              Custom slug{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground shrink-0">
                /f/
              </span>
              <Input
                id="slug"
                placeholder="my-form"
                {...register("slug")}
              />
            </div>
            {errors.slug && (
              <p className="text-xs text-destructive">{errors.slug.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Leave blank to auto-generate a slug
            </p>
          </div>

          <div className="space-y-2">
            <Label>Visibility</Label>
            <RadioGroup
              value={visibility}
              onValueChange={(v) =>
                setValue("visibility", v as "public" | "unlisted")
              }
              className="space-y-2"
            >
              <div
                className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                  visibility === "public"
                    ? "border-foreground bg-secondary/50"
                    : "hover:bg-secondary/30"
                }`}
              >
                <RadioGroupItem value="public" id="public" className="mt-0.5" />
                <label htmlFor="public" className="cursor-pointer">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Globe className="h-4 w-4" />
                    Public
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Appears on the explore page
                  </p>
                </label>
              </div>

              <div
                className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                  visibility === "unlisted"
                    ? "border-foreground bg-secondary/50"
                    : "hover:bg-secondary/30"
                }`}
              >
                <RadioGroupItem value="unlisted" id="unlisted" className="mt-0.5" />
                <label htmlFor="unlisted" className="cursor-pointer">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Lock className="h-4 w-4" />
                    Unlisted
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Only accessible via direct link
                  </p>
                </label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Create and add fields
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard/forms">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}