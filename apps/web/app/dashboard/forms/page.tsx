"use client";

import { useState } from "react";
import Link from "next/link";
import { trpc } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Input } from "~/components/ui/input";
import { Skeleton } from "~/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import {
  Plus,
  MoreHorizontal,
  Edit,
  BarChart3,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  ExternalLink,
  Search,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

export default function FormsListPage() {
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const { data: forms, isLoading } = trpc.forms.list.useQuery(undefined);

  const publishMutation = trpc.forms.publish.useMutation({
    onSuccess: () => {
      utils.forms.list.invalidate();
      toast.success("Form published");
    },
    onError: (e) => toast.error(e.message),
  });

  const unpublishMutation = trpc.forms.unpublish.useMutation({
    onSuccess: () => {
      utils.forms.list.invalidate();
      toast.success("Form unpublished");
    },
  });

  const deleteMutation = trpc.forms.delete.useMutation({
    onSuccess: () => {
      utils.forms.list.invalidate();
      toast.success("Form deleted");
      setDeleteId(null);
    },
  });

  const cloneMutation = trpc.forms.clone.useMutation({
    onSuccess: () => {
      utils.forms.list.invalidate();
      toast.success("Form cloned");
    },
  });

  const filtered = forms?.filter(
    (f) =>
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      f.slug.toLowerCase().includes(search.toLowerCase())
  );

  const appUrl =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">My Forms</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {forms?.length ?? 0} forms total
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/dashboard/forms/new">
            <Plus className="h-4 w-4 mr-2" />
            New Form
          </Link>
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search forms..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !filtered?.length ? (
        <div className="text-center py-16 rounded-lg border border-dashed">
          <FileText className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm mb-4">
            {search ? "No forms match your search." : "No forms yet."}
          </p>
          {!search && (
            <Button size="sm" asChild>
              <Link href="/dashboard/forms/new">
                <Plus className="h-4 w-4 mr-2" />
                Create your first form
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border bg-card divide-y">
          {filtered.map((form) => (
            <div key={form.id} className="flex items-center gap-4 px-5 py-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/dashboard/forms/${form.id}`}
                    className="text-sm font-medium hover:underline truncate"
                  >
                    {form.title}
                  </Link>
                  <Badge
                    variant={form.status === "published" ? "default" : "secondary"}
                  >
                    {form.status}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {form.visibility}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  /f/{form.slug}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                  <Link href={`/dashboard/forms/${form.id}/responses`}>
                    <BarChart3 className="h-4 w-4" />
                  </Link>
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem asChild>
                      <Link href={`/dashboard/forms/${form.id}`}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/f/${form.slug}`} target="_blank">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Preview
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        navigator.clipboard.writeText(`${appUrl}/f/${form.slug}`);
                        toast.success("Link copied");
                      }}
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Copy link
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {form.status === "published" ? (
                      <DropdownMenuItem
                        onClick={() => unpublishMutation.mutate({ id: form.id })}
                      >
                        <EyeOff className="mr-2 h-4 w-4" />
                        Unpublish
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={() => publishMutation.mutate({ id: form.id })}
                      >
                        <Eye className="mr-2 h-4 w-4" />
                        Publish
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => cloneMutation.mutate({ id: form.id })}
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Clone
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => setDeleteId(form.id)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this form?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the form and all its responses.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}