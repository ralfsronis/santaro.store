import View, { viewMetadata } from "@/views/GalleryView";

export const generateMetadata = () => viewMetadata("en");

export default function Page() {
  return <View locale="en" />;
}
