import type { Metadata } from "next";
import { Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { createArtwork } from "../actions";

export const metadata: Metadata = { title: "New artwork" };

export default function NewArtworkPage() {
  return (
    <>
      <PageHeader title="New artwork" sub="Starts as a draft — nothing is public until you publish it." />
      <Card className="max-w-xl">
        <form action={createArtwork} className="grid gap-4">
          <Field label="Title (Latvian)">
            <input name="title" required maxLength={200} className={inputCls} autoFocus />
          </Field>
          <Button type="submit">Create draft</Button>
        </form>
      </Card>
    </>
  );
}
