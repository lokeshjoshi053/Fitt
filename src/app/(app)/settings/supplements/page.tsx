import { SupplementLibrary } from "@/components/supplement-library";
import { getSupplements } from "@/server/data";

export default async function SupplementsPage() {
  return <SupplementLibrary supplements={await getSupplements()} />;
}
