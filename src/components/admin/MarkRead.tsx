"use client";

import { useEffect } from "react";
import { setMessageStatus } from "@/app/admin/(panel)/messages/actions";

/** Opening a new message marks it read (a mutation, so it runs as an action, not during render). */
export function MarkRead({ id }: { id: string }) {
  useEffect(() => {
    setMessageStatus(id, "read");
  }, [id]);
  return null;
}
