"use client";

// src/components/checkout/CommuneSelect.tsx

import { useMemo } from "react";
import allCommunes from "@/lib/data/algeria-communes.json";
import { fieldControlClass, fieldErrorControlClass } from "@/components/ui/form-field";

interface CommuneSelectProps {
  id: string;
  wilayaId: number | "";
  value: string;
  onChange: (communeId: string) => void;
  hasError?: boolean;
}

export function CommuneSelect({ id, wilayaId, value, onChange, hasError }: CommuneSelectProps) {
  const communes = useMemo(
    () => (wilayaId === "" ? [] : allCommunes.filter((c) => c.wilayaId === wilayaId)),
    [wilayaId]
  );

  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={wilayaId === ""}
      className={`${fieldControlClass} ${hasError ? fieldErrorControlClass : ""}`}
      aria-invalid={hasError || undefined}
    >
      <option value="" disabled>
        {wilayaId === "" ? "اختر الولاية أولًا" : "اختر البلدية"}
      </option>
      {communes.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
