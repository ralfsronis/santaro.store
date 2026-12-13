import type { Metadata } from "next";
import { Button, Card, Field, inputCls, PageHeader } from "@/components/admin/ui";
import { createPost } from "../actions";

export const metadata: Metadata = { title: "New post" };

export default function NewPostPage() {
  return (
    <>
      <PageHeader title="New post" sub="Starts as a private draft that saves itself as you write." />
      <Card className="max-w-xl">
        <form action={createPost} className="grid gap-4">
          <Field label="Title (Latvian)">
            <input name="title" required maxLength={200} className={inputCls} autoFocus />
          </Field>
          <Button type="submit">Create draft</Button>
        </form>
      </Card>
    </>
  );
}
