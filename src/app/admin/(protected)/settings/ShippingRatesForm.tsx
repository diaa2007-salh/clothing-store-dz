"use client";

// src/app/admin/(protected)/settings/ShippingRatesForm.tsx

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { updateShippingRates, type ShippingRatesActionState } from "./actions";

export interface WilayaRateRow {
  id: number;
  code: string;
  name: string;
  homeFee: number;
  deskFee: number;
  isDeskAvailable: boolean;
}

const initialState: ShippingRatesActionState = {};

export function ShippingRatesForm({ rows }: { rows: WilayaRateRow[] }) {
  const [state, formAction, isPending] = useActionState(updateShippingRates, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-sm text-error-600" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-success-100 px-3 py-2 text-sm text-success-600">
          تم تحديث أسعار {state.updatedCount} ولاية
        </p>
      )}

      <div className="max-h-[28rem] overflow-y-auto rounded-2xl border border-ink-100 dark:border-ink-700">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white dark:bg-ink-900">
            <tr className="border-b border-ink-100 text-xs text-ink-600 dark:border-ink-700 dark:text-ink-100/60">
              <th className="px-3 py-2 text-start font-medium">الولاية</th>
              <th className="px-3 py-2 text-start font-medium">توصيل المنزل (دج)</th>
              <th className="px-3 py-2 text-start font-medium">توصيل المكتب (دج)</th>
              <th className="px-3 py-2 text-start font-medium">مكتب متوفر؟</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.id} className="border-b border-ink-100 last:border-0 dark:border-ink-700">
                <td className="whitespace-nowrap px-3 py-1.5 text-ink-900 dark:text-ink-50">
                  <span className="ltr-nums text-ink-600 dark:text-ink-100/50">{w.code}</span> {w.name}
                </td>
                <td className="px-3 py-1.5">
                  <input
                    type="number"
                    min={0}
                    name={`home_${w.id}`}
                    defaultValue={w.homeFee}
                    className="w-24 rounded-lg border border-ink-100 bg-white px-2 py-1 text-sm ltr-nums outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-950"
                  />
                </td>
                <td className="px-3 py-1.5">
                  <input
                    type="number"
                    min={0}
                    name={`desk_${w.id}`}
                    defaultValue={w.deskFee}
                    className="w-24 rounded-lg border border-ink-100 bg-white px-2 py-1 text-sm ltr-nums outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-950"
                  />
                </td>
                <td className="px-3 py-1.5">
                  <input type="checkbox" name={`desk_available_${w.id}`} defaultChecked={w.isDeskAvailable} className="size-4" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex items-center gap-2 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 disabled:opacity-60 dark:bg-gold-600 dark:text-ink-950"
      >
        {isPending && <Loader2 className="size-3.5 animate-spin" />}
        حفظ كل الأسعار
      </button>
    </form>
  );
}
