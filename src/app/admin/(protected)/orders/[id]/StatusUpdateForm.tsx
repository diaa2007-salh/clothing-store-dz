"use client";

// src/app/admin/orders/[id]/StatusUpdateForm.tsx

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateOrderStatus } from "../actions";
import { ORDER_STATUS_LABELS } from "@/components/admin/StatusBadge";
import type { OrderStatus } from "@/generated/prisma/client";

export function StatusUpdateForm({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const [selected, setSelected] = useState<OrderStatus>(currentStatus);
  const [isPending, startTransition] = useTransition();

  function handleChange(next: OrderStatus) {
    setSelected(next);
    startTransition(async () => {
      await updateOrderStatus(orderId, next);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={selected}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value as OrderStatus)}
        className="rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 disabled:opacity-60 dark:border-ink-700 dark:bg-ink-900"
      >
        {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {isPending && <Loader2 className="size-4 animate-spin text-ink-600" />}
    </div>
  );
}
