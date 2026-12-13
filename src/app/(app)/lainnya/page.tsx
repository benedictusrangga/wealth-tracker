import type { Metadata } from "next";
import { MoreMenu } from "@/components/nav";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Lainnya" };
export default function Page() {
  return (
    <>
      <PageHeader title="Menu lainnya" />
      <MoreMenu />
    </>
  );
}
