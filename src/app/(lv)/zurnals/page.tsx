import View, { viewMetadata } from "@/views/JournalView";

export const generateMetadata = () => viewMetadata("lv");

export default function Page() {
  return <View locale="lv" />;
}
