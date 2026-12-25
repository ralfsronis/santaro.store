import View, { viewMetadata } from "@/views/GalleryView";

export const generateMetadata = () => viewMetadata("lv");

export default function Page() {
  return <View locale="lv" />;
}
