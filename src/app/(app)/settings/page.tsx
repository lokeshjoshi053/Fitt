import { SettingsView } from "@/components/settings-view";
import { getSettings } from "@/server/data";

export default async function SettingsPage() {
  const { id: _id, ...values } = await getSettings();
  return <SettingsView values={values} />;
}
