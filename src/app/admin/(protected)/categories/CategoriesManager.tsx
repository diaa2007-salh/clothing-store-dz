"use client";

// src/app/admin/(protected)/categories/CategoriesManager.tsx

import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { CategoryForm, type CategoryFormValues, type RootCategoryOption } from "./CategoryForm";
import { deleteCategory, toggleCategoryActive } from "./actions";

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  displayOrder: number;
  isActive: boolean;
  productCount: number;
  children: CategoryNode[];
}

export function CategoriesManager({ tree, roots }: { tree: CategoryNode[]; roots: RootCategoryOption[] }) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {showCreate ? (
        <CategoryForm rootOptions={roots} onDone={() => setShowCreate(false)} />
      ) : (
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-xl bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950"
        >
          <Plus className="size-4" /> فئة جديدة
        </button>
      )}

      <div className="space-y-3">
        {tree.map((root) => (
          <CategoryBranch
            key={root.id}
            node={root}
            depth={0}
            roots={roots}
            editingId={editingId}
            setEditingId={setEditingId}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryBranch({
  node,
  depth,
  roots,
  editingId,
  setEditingId,
}: {
  node: CategoryNode;
  depth: number;
  roots: RootCategoryOption[];
  editingId: string | null;
  setEditingId: (id: string | null) => void;
}) {
  if (editingId === node.id) {
    const values: CategoryFormValues = {
      id: node.id,
      name: node.name,
      slug: node.slug,
      parentId: node.parentId,
      displayOrder: node.displayOrder,
      isActive: node.isActive,
    };
    return (
      <div style={{ marginInlineStart: depth * 24 }}>
        <CategoryForm initialValues={values} rootOptions={roots} onDone={() => setEditingId(null)} />
      </div>
    );
  }

  return (
    <div>
      <CategoryRow node={node} depth={depth} onEdit={() => setEditingId(node.id)} />
      {node.children.map((child) => (
        <CategoryBranch
          key={child.id}
          node={child}
          depth={depth + 1}
          roots={roots}
          editingId={editingId}
          setEditingId={setEditingId}
        />
      ))}
    </div>
  );
}

function CategoryRow({ node, depth, onEdit }: { node: CategoryNode; depth: number; onEdit: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleToggle() {
    startTransition(() => toggleCategoryActive(node.id));
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteCategory(node.id);
      if (!result.success) {
        setDeleteError(result.error ?? "تعذّر الحذف");
        setConfirmingDelete(false);
      }
    });
  }

  return (
    <div
      style={{ marginInlineStart: depth * 24 }}
      className="flex items-center gap-3 border-b border-ink-100 py-2.5 last:border-0 dark:border-ink-700"
    >
      <span className="flex-1 text-sm font-medium text-ink-900 dark:text-ink-50">
        {depth > 0 && "— "}
        {node.name}
      </span>
      <span dir="ltr" className="text-xs text-ink-600 dark:text-ink-100/50">
        {node.slug}
      </span>
      <span className="ltr-nums rounded-full bg-ink-50 px-2 py-0.5 text-xs text-ink-600 dark:bg-ink-800 dark:text-ink-100/70">
        {node.productCount} منتج
      </span>

      <button
        onClick={handleToggle}
        disabled={isPending}
        className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
          node.isActive
            ? "bg-success-100 text-success-600"
            : "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-100/60"
        }`}
      >
        {node.isActive ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
        {node.isActive ? "نشطة" : "معطّلة"}
      </button>

      <button
        onClick={onEdit}
        className="flex size-7 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-50 dark:text-ink-100/70 dark:hover:bg-ink-800"
        aria-label="تعديل"
      >
        <Pencil className="size-3.5" />
      </button>

      {confirmingDelete ? (
        <div className="flex items-center gap-1">
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="rounded-lg bg-error-600 px-2 py-1 text-xs font-medium text-white"
          >
            تأكيد
          </button>
          <button
            onClick={() => setConfirmingDelete(false)}
            className="rounded-lg border border-ink-100 px-2 py-1 text-xs dark:border-ink-700"
          >
            إلغاء
          </button>
        </div>
      ) : (
        <button
          onClick={() => setConfirmingDelete(true)}
          className="flex size-7 items-center justify-center rounded-lg text-ink-600 hover:bg-error-100 hover:text-error-600 dark:text-ink-100/70"
          aria-label="حذف"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}

      {deleteError && <span className="text-xs text-error-600">{deleteError}</span>}
    </div>
  );
}
