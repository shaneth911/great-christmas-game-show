import { DisplayClient } from "./client";
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <DisplayClient code={code.toUpperCase()} />;
}
