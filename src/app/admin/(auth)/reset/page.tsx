import type { Metadata } from "next";
import { ResetForm } from "@/components/admin/AuthForms";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPage() {
  return <ResetForm />;
}
