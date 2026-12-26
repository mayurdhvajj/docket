"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useTr } from "@/components/app/Frame";
import { sitePath } from "@/lib/tr";

/** A link that stays in the language the visitor is reading. */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={sitePath(useTr().lang, href)} {...rest} />;
}
