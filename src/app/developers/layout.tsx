import { Suspense } from "react";
import { DocsFrame } from "@/components/docs/DocsFrame";

export default function Layout({ children }: LayoutProps<"/developers">) {
  return <Suspense><DocsFrame>{children}</DocsFrame></Suspense>;
}
