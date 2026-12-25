import View, { viewMetadata } from "@/views/AboutView";

export const generateMetadata = () => viewMetadata("lv");

export default function Page() {
  return <View locale="lv" />;
}
