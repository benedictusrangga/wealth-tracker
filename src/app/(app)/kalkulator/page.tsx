import type { Metadata } from "next";
import { CompoundCalculator } from "@/components/compound-calculator";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Kalkulator bunga majemuk" };

export default function Page() {
  return (
    <>
      <PageHeader title="Kalkulator bunga majemuk" description="Perkirakan hasil investasi rutin dari waktu ke waktu." />
      <CompoundCalculator />
    </>
  );
}
