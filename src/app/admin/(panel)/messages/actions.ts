"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { adminForAction, logActivity } from "@/lib/admin/auth";

export async function setMessageStatus(id: string, status: "new" | "read" | "archived") {
  const ctx = await adminForAction();
  if (!["new", "read", "archived"].includes(status)) throw new Error("Invalid status");
  await ctx.db.from("contact_messages").update({ status }).eq("id", id);
  refresh();
}

export async function deleteMessage(id: string) {
  const ctx = await adminForAction();
  const { data } = await ctx.db.from("contact_messages").select("attachment_path, name").eq("id", id).single();
  if (data?.attachment_path) await ctx.db.storage.from("attachments").remove([data.attachment_path]);
  const { error } = await ctx.db.from("contact_messages").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logActivity(ctx, "deleted", "message", id, data?.name);
  redirect("/admin/messages");
}
