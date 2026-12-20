import type { Metadata } from "next";
import ModernGame from "@/components/ModernGame";

export const metadata: Metadata = { title: "Arena Battle · v2 Modern Arena" };

export default function ModernPage() {
  return <ModernGame />;
}
