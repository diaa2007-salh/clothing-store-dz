"use server";

// src/app/admin/actions.ts

import { redirect } from "next/navigation";
import { destroySession } from "@/lib/auth";

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}
