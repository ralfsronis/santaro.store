import View, { viewMetadata } from "@/views/JournalView";

export const generateMetadata = () => viewMetadata("en");

export default function Page() {
  return <View locale="en" />;
}
