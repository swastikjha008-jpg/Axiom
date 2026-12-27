import type { Metadata } from "next";
import { SessionView } from "@/components/research/session-view";

export const metadata: Metadata = { title: "Research session" };

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SessionView key={id} id={id} />;
}
