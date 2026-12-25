import View, { viewMetadata } from "@/views/HomeView";

export const generateMetadata = () => viewMetadata("lv");

export default function Page() {
  return <View locale="lv" />;
}
