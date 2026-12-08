"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Light only: the product has no dark mode. */
function Toaster(props: ToasterProps) {
  return <Sonner theme="light" position="bottom-right" {...props} />;
}

export { Toaster };
