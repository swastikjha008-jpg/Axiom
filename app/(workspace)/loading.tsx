import BoxLoader from "@/components/ui/box-loader";

export default function Loading() {
  return <div className="workspace-loading"><BoxLoader /><p>Opening workspace…</p></div>;
}
