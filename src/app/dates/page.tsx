import { redirect } from "next/navigation";

/** Legacy date route — Coin Clash lives at /clash */
export default function DatesRedirectPage() {
  redirect("/clash");
}
