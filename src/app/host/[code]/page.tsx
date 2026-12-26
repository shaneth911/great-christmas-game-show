import { HostClient } from "./client";
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <HostClient code={code.toUpperCase()} />;
}
