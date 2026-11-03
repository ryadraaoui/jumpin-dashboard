import { notFound } from "next/navigation";

/** Any unknown path under a locale renders the styled 404 inside the site layout. */
export default function CatchAll() {
  notFound();
}
