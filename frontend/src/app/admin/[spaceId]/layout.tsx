import { STATIC_SPACE_IDS } from "@/config/static-paths";

export function generateStaticParams() {
  return STATIC_SPACE_IDS.map((spaceId) => ({
    spaceId,
  }));
}

export default function AdminSpaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}


