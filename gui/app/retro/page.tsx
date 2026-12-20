import type { Metadata } from "next";
import RetroGame from "@/components/RetroGame";

export const metadata: Metadata = { title: "Arena Battle · v1 Retro Terminal" };

export default function RetroPage() {
  return <RetroGame />;
}
