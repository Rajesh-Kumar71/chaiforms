"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Skeleton } from "~/components/ui/skeleton";
import { Separator } from "~/components/ui/separator";
import { AlertCircle, Loader2, Star } from "lucide-react";
import { toast } from "sonner";

interface Answer {
  fieldId: string;
  value?: string;
  valueJson?: unknown;
}

function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
          className="transition-transform hover:scale-110"
        >
          <Star
            className={`h-7 w-7 transition-colors ${
              (hovered || value) >= star
                ? "fill-foreground text-foreground"
                : "text-muted-foreground"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function FormFillPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();

  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [respondentEmail, setRespondentEmail] = useState("");
  const [sendCopy, setSendCopy] = useState(false);

  const { data, isLoading, error } = trpc.forms.getBySlug.useQuery({ slug });

  const submitMutation = trpc.responses.submit.useMutation({
    onSuccess: (res) => {
      router.push(`/f/${slug}/thank-you?rid=${res.responseId}`);
    },
    onError: (err) => toast.error(err.message),
  });

  function setAnswer(fieldId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [fieldId]: { fieldId, value } }));
  }

  function setJsonAnswer(fieldId: string, valueJson: unknown) {
    setAnswers((prev) => ({ ...prev, [fieldId]: { fieldId, valueJson } }));
  }

  function handleSubmit() {
    if (!data) return;

    submitMutation.mutate({
      formId: data.form.id,
      answers: Object.values(answers),
      respondentEmail: respondentEmail || undefined,
      sendCopy,
    });
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-lg space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <AlertCircle className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-xl font-semibold mb-2">Form not available</h1>
          <p className="text-sm text-muted-foreground">
            {error?.message ?? "This form does not exist or has been unpublished."}
          </p>
        </div>
      </div>
    );
  }

  const { form, fields } = data;
  const settings = form.settings as {
    thankYouMessage?: string;
    submitButtonText?: string;
  };

  return (
    <div className="min-h-screen bg-secondary/30 py-12 px-4">
      <div className="max-w-lg mx-auto space-y-4">
        <div className="mb-8">
          <p className="text-xs text-muted-foreground mb-3">
            Powered by ChaiForms
          </p>
          <h1 className="text-2xl font-semibold mb-2">{form.title}</h1>
          {form.description && (
            <p className="text-sm text-muted-foreground">{form.description}</p>
          )}
          {form.expiresAt && (
            <p className="text-xs text-muted-foreground mt-2">
              Expires {new Date(form.expiresAt).toLocaleDateString()}
            </p>
          )}
        </div>

        {fields.map((field) => {
          const options =
            (field.options as { label: string; value: string }[]) ?? [];
          const currentValue = answers[field.id]?.value ?? "";

          return (
            <div
              key={field.id}
              className="bg-background rounded-lg border p-5 space-y-3"
            >
              <Label className="text-sm font-medium">
                {field.label}
                {field.required && (
                  <span className="text-destructive ml-1">*</span>
                )}
              </Label>

              {field.helpText && (
                <p className="text-xs text-muted-foreground">{field.helpText}</p>
              )}

              {field.type === "short_text" && (
                <Input
                  placeholder={field.placeholder ?? ""}
                  value={currentValue}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                />
              )}

              {field.type === "long_text" && (
                <Textarea
                  placeholder={field.placeholder ?? ""}
                  value={currentValue}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                  rows={4}
                />
              )}

              {field.type === "email" && (
                <Input
                  type="email"
                  placeholder={field.placeholder ?? "your@email.com"}
                  value={currentValue}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                />
              )}

              {field.type === "number" && (
                <Input
                  type="number"
                  placeholder={field.placeholder ?? "0"}
                  value={currentValue}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                />
              )}

              {field.type === "date" && (
                <Input
                  type="date"
                  value={currentValue}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                />
              )}

              {field.type === "rating" && (
                <StarRating
                  value={Number(currentValue) || 0}
                  onChange={(v) => setAnswer(field.id, String(v))}
                />
              )}

              {field.type === "checkbox" && (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={field.id}
                    checked={currentValue === "true"}
                    onCheckedChange={(checked) =>
                      setAnswer(field.id, checked ? "true" : "false")
                    }
                  />
                  <label htmlFor={field.id} className="text-sm cursor-pointer">
                    Yes
                  </label>
                </div>
              )}

              {(field.type === "single_select" || field.type === "dropdown") && (
                <RadioGroup
                  value={currentValue}
                  onValueChange={(v) => setAnswer(field.id, v)}
                  className="space-y-2"
                >
                  {options.map((opt) => (
                    <div
                      key={opt.value}
                      className={`flex items-center gap-2 p-3 rounded-md border cursor-pointer transition-colors hover:bg-secondary/50 ${
                        currentValue === opt.value
                          ? "border-foreground bg-secondary/50"
                          : ""
                      }`}
                    >
                      <RadioGroupItem
                        value={opt.value}
                        id={`${field.id}-${opt.value}`}
                      />
                      <label
                        htmlFor={`${field.id}-${opt.value}`}
                        className="text-sm cursor-pointer flex-1"
                      >
                        {opt.label}
                      </label>
                    </div>
                  ))}
                </RadioGroup>
              )}

              {field.type === "multi_select" && (
                <div className="space-y-2">
                  {options.map((opt) => {
                    const selected: string[] = JSON.parse(currentValue || "[]");
                    const isChecked = selected.includes(opt.value);

                    return (
                      <div
                        key={opt.value}
                        className={`flex items-center gap-2 p-3 rounded-md border cursor-pointer transition-colors hover:bg-secondary/50 ${
                          isChecked ? "border-foreground bg-secondary/50" : ""
                        }`}
                      >
                        <Checkbox
                          id={`${field.id}-${opt.value}`}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            const prev: string[] = JSON.parse(
                              currentValue || "[]"
                            );
                            const next = checked
                              ? [...prev, opt.value]
                              : prev.filter((v) => v !== opt.value);
                            setAnswer(field.id, JSON.stringify(next));
                          }}
                        />
                        <label
                          htmlFor={`${field.id}-${opt.value}`}
                          className="text-sm cursor-pointer flex-1"
                        >
                          {opt.label}
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <div className="bg-background rounded-lg border p-5 space-y-3">
          <Label className="text-sm font-medium">
            Email address{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Input
            type="email"
            placeholder="your@email.com"
            value={respondentEmail}
            onChange={(e) => setRespondentEmail(e.target.value)}
          />
          {respondentEmail && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="send-copy"
                checked={sendCopy}
                onCheckedChange={(v) => setSendCopy(!!v)}
              />
              <label
                htmlFor="send-copy"
                className="text-sm cursor-pointer text-muted-foreground"
              >
                Send me a copy of my response
              </label>
            </div>
          )}
        </div>

        <Separator />

        <Button
          className="w-full"
          size="lg"
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
        >
          {submitMutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          {settings.submitButtonText ?? "Submit"}
        </Button>

        <p className="text-center text-xs text-muted-foreground pb-8">
          Powered by ChaiForms
        </p>
      </div>
    </div>
  );
}