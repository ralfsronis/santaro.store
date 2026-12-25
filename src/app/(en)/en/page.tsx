import View, { viewMetadata } from "@/views/HomeView";

export const generateMetadata = () => viewMetadata("en");

export default function Page() {
  return <View locale="en" />;
}
