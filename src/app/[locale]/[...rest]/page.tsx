import { notFound } from "next/navigation";

// Always a 404; there is nothing to validate for instant navigation here.
export const instant = false;

export default function CatchAll(): never {
  notFound();
}
