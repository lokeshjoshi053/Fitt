import { RoutineEditor } from "@/components/routine-editor";
import { getAllRoutineItems, getSupplements } from "@/server/data";

export default async function RoutinePage() {
  const [items, supplements] = await Promise.all([getAllRoutineItems(), getSupplements()]);
  return <RoutineEditor items={items.filter((i) => i.removedOn === null && i.active)} supplements={supplements} />;
}
