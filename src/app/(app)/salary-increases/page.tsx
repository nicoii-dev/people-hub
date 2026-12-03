import type { Metadata } from "next";
import { SalaryIncreaseView } from "@/features/salary-increases/salary-increase-view";

export const metadata: Metadata = {
  title: "Salary Increases",
};

export default function SalaryIncreasesPage() {
  return <SalaryIncreaseView />;
}
