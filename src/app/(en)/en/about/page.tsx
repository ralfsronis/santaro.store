import View, { viewMetadata } from "@/views/AboutView";

export const generateMetadata = () => viewMetadata("en");

export default function Page() {
  return <View locale="en" />;
}
