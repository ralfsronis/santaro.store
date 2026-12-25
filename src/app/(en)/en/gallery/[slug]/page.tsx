import View, { staticSlugs, viewMetadata } from "@/views/ArtworkView";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = staticSlugs;
export const generateMetadata = async ({ params }: Props) => viewMetadata("en", (await params).slug);

export default async function Page({ params }: Props) {
  return <View locale="en" slug={(await params).slug} />;
}
