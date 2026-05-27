"use client";

import { use, useState } from "react";
import Link from "next/link";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";
import { Switch } from "~/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import {
  ArrowLeft,
  Plus,
  GripVertical,
  Trash2,
  Pencil,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type FieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "number"
  | "single_select"
  | "multi_select"
  | "checkbox"
  | "rating"
  | "date"
  | "dropdown";

const FIELD_TYPES: { value: FieldType; label: string; icon: string }[] = [
  { value: "short_text", label: "Short Text", icon: "Aa" },
  { value: "long_text", label: "Long Text", icon: "¶" },
  { value: "email", label: "Email", icon: "@" },
  { value: "number", label: "Number", icon: "#" },
  { value: "single_select", label: "Single Select", icon: "◉" },
  { value: "multi_select", label: "Multi Select", icon: "☑" },
  { value: "checkbox", label: "Checkbox", icon: "✓" },
  { value: "rating", label: "Rating (1-5)", icon: "★" },
  { value: "date", label: "Date", icon: "📅" },
  { value: "dropdown", label: "Dropdown", icon: "▼" },
];

const HAS_OPTIONS: FieldType[] = ["single_select", "multi_select", "dropdown"];

type FieldRow = {
  id: string;
  type: string;
  label: string;
  required: boolean;
  options?: unknown;
};

function SortableField({
  field,
  onEdit,
  onDelete,
}: {
  field: FieldRow;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
  });

  const typeInfo = FIELD_TYPES.find((t) => t.value === field.type);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 px-4 py-3 bg-card border rounded-lg ${
        isDragging ? "shadow-lg opacity-75" : ""
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab text-muted-foreground hover:text-foreground shrink-0"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="w-7 h-7 rounded border bg-secondary flex items-center justify-center text-xs font-bold shrink-0">
        {typeInfo?.icon}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{field.label}</p>
        <p className="text-xs text-muted-foreground">{typeInfo?.label}</p>
      </div>

      {field.required && (
        <Badge variant="outline" className="text-xs shrink-0">
          required
        </Badge>
      )}

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0"
        onClick={onEdit}
      >
        <Pencil className="h-3.5 w-3.5" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
        onClick={onDelete}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export default function FormEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const utils = trpc.useUtils();

  const [addOpen, setAddOpen] = useState(false);
  const [newType, setNewType] = useState<FieldType>("short_text");
  const [newLabel, setNewLabel] = useState("");
  const [newRequired, setNewRequired] = useState(false);
  const [newOptions, setNewOptions] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editFieldId, setEditFieldId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editRequired, setEditRequired] = useState(false);
  const [editOptions, setEditOptions] = useState("");
  const [editType, setEditType] = useState<FieldType>("short_text");

  const appUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const { data, isLoading } = trpc.forms.getById.useQuery({ id });

  const publishMutation = trpc.forms.publish.useMutation({
    onSuccess: () => {
      utils.forms.getById.invalidate({ id });
      toast.success("Form published");
    },
    onError: (e) => toast.error(e.message),
  });

  const unpublishMutation = trpc.forms.unpublish.useMutation({
    onSuccess: () => {
      utils.forms.getById.invalidate({ id });
      toast.success("Form unpublished");
    },
  });

  const addFieldMutation = trpc.fields.add.useMutation({
    onSuccess: () => {
      utils.forms.getById.invalidate({ id });
      setAddOpen(false);
      setNewLabel("");
      setNewRequired(false);
      setNewOptions("");
      toast.success("Field added");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateFieldMutation = trpc.fields.update.useMutation({
    onSuccess: () => {
      utils.forms.getById.invalidate({ id });
      setEditOpen(false);
      setEditFieldId(null);
      toast.success("Field updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteFieldMutation = trpc.fields.delete.useMutation({
    onSuccess: () => {
      utils.forms.getById.invalidate({ id });
      toast.success("Field deleted");
    },
  });

  const reorderMutation = trpc.fields.reorder.useMutation();

  function handleAddField() {
    if (!newLabel.trim()) {
      toast.error("Label is required");
      return;
    }

    if (HAS_OPTIONS.includes(newType) && !newOptions.trim()) {
      toast.error("Options are required for this field type");
      return;
    }

    let options: { label: string; value: string }[] | undefined;
    if (HAS_OPTIONS.includes(newType) && newOptions.trim()) {
      options = newOptions
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => ({
          label: line.trim(),
          value: line.trim().toLowerCase().replace(/\s+/g, "_"),
        }));
    }

    addFieldMutation.mutate({
      formId: id,
      type: newType,
      label: newLabel.trim(),
      required: newRequired,
      options,
    });
  }

  function handleOpenEdit(field: FieldRow) {
    const opts = (field.options as { label: string; value: string }[]) ?? [];
    setEditFieldId(field.id);
    setEditLabel(field.label);
    setEditRequired(field.required);
    setEditType(field.type as FieldType);
    setEditOptions(opts.map((o) => o.label).join("\n"));
    setEditOpen(true);
  }

  function handleUpdateField() {
    if (!editFieldId) return;

    if (!editLabel.trim()) {
      toast.error("Label is required");
      return;
    }

    if (HAS_OPTIONS.includes(editType) && !editOptions.trim()) {
      toast.error("Options are required for this field type");
      return;
    }

    let options: { label: string; value: string }[] | undefined;
    if (HAS_OPTIONS.includes(editType) && editOptions.trim()) {
      options = editOptions
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => ({
          label: line.trim(),
          value: line.trim().toLowerCase().replace(/\s+/g, "_"),
        }));
    }

    updateFieldMutation.mutate({
      id: editFieldId,
      formId: id,
      label: editLabel.trim(),
      required: editRequired,
      options,
    });
  }
  function handleDragEnd(event: {
    active: { id: string | number };
    over: { id: string | number } | null;
  }) {
    if (!event.over || !data) return;
    if (event.active.id === event.over.id) return;

    const oldIndex = data.fields.findIndex((f) => f.id === event.active.id);
    const newIndex = data.fields.findIndex((f) => f.id === event.over!.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newOrder = [...data.fields];
    const [moved] = newOrder.splice(oldIndex, 1);
    newOrder.splice(newIndex, 0, moved!);

    utils.forms.getById.setData({ id }, { ...data, fields: newOrder });

    reorderMutation.mutate({
      formId: id,
      orderedIds: newOrder.map((f) => f.id),
    });
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-20 text-muted-foreground">Form not found.</div>;
  }

  const { form, fields } = data;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-start gap-3 flex-wrap">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/forms">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Forms
          </Link>
        </Button>

        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-semibold">{form.title}</h1>
            <Badge variant={form.status === "published" ? "default" : "secondary"}>
              {form.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">/f/{form.slug}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/f/${form.slug}`} target="_blank">
            <ExternalLink className="h-3.5 w-3.5 mr-1" />
            Preview
          </Link>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(`${appUrl}/f/${form.slug}`);
            toast.success("Link copied");
          }}
        >
          <Copy className="h-3.5 w-3.5 mr-1" />
          Copy link
        </Button>

        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/forms/${id}/responses`}>
            <BarChart3 className="h-3.5 w-3.5 mr-1" />
            Responses
          </Link>
        </Button>

        {form.status === "published" ? (
          <Button variant="outline" size="sm" onClick={() => unpublishMutation.mutate({ id })}>
            <EyeOff className="h-3.5 w-3.5 mr-1" />
            Unpublish
          </Button>
        ) : (
          <Button size="sm" onClick={() => publishMutation.mutate({ id })}>
            <Eye className="h-3.5 w-3.5 mr-1" />
            Publish
          </Button>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">
            Fields <span className="text-muted-foreground font-normal">({fields.length})</span>
          </h2>
          <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add field
          </Button>
        </div>

        {fields.length === 0 ? (
          <div className="text-center py-12 rounded-lg border border-dashed">
            <p className="text-sm text-muted-foreground mb-3">
              No fields yet. Add your first field to get started.
            </p>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add field
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {fields.map((field) => (
                  <SortableField
                    key={field.id}
                    field={field}
                    onEdit={() => handleOpenEdit(field)}
                    onDelete={() => deleteFieldMutation.mutate({ id: field.id, formId: id })}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {fields.length > 0 && form.status !== "published" && (
        <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border">
          <p className="text-sm text-muted-foreground">Ready to go live?</p>
          <Button size="sm" onClick={() => publishMutation.mutate({ id })}>
            <Eye className="h-4 w-4 mr-1" />
            Publish form
          </Button>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Field</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Field type</Label>
              <Select value={newType} onValueChange={(v) => setNewType(v as FieldType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIELD_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.icon} {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Question / Label *</Label>
              <Input
                placeholder="e.g. What is your name?"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
              />
            </div>

            {HAS_OPTIONS.includes(newType) && (
              <div className="space-y-1">
                <Label>Options (one per line)</Label>
                <textarea
                  className="w-full rounded-md border px-3 py-2 text-sm min-h-[80px] bg-background resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder={"Option A\nOption B\nOption C"}
                  value={newOptions}
                  onChange={(e) => setNewOptions(e.target.value)}
                />
              </div>
            )}

            <div className="flex items-center gap-3">
              <Switch id="required" checked={newRequired} onCheckedChange={setNewRequired} />
              <Label htmlFor="required" className="cursor-pointer">
                Required field
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddField} disabled={addFieldMutation.isPending}>
              Add field
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Field</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Field type</Label>
              <div className="flex items-center h-9 px-3 rounded-md border bg-secondary/50 text-sm text-muted-foreground">
                {FIELD_TYPES.find((t) => t.value === editType)?.icon}{" "}
                {FIELD_TYPES.find((t) => t.value === editType)?.label}
              </div>
            </div>

            <div className="space-y-1">
              <Label>Question / Label *</Label>
              <Input
                placeholder="e.g. What is your name?"
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
              />
            </div>

            {HAS_OPTIONS.includes(editType) && (
              <div className="space-y-1">
                <Label>Options (one per line)</Label>
                <textarea
                  className="w-full rounded-md border px-3 py-2 text-sm min-h-[80px] bg-background resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder={"Option A\nOption B\nOption C"}
                  value={editOptions}
                  onChange={(e) => setEditOptions(e.target.value)}
                />
              </div>
            )}

            <div className="flex items-center gap-3">
              <Switch id="edit-required" checked={editRequired} onCheckedChange={setEditRequired} />
              <Label htmlFor="edit-required" className="cursor-pointer">
                Required field
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateField} disabled={updateFieldMutation.isPending}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
