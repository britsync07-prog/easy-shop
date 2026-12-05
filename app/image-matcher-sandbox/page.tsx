import type { Metadata } from "next";
import { ImageMatcherLab } from "@/components/sandbox/image-matcher-lab";

export const metadata: Metadata = {
  title: "Image matcher sandbox",
  description: "A local-only visual product matching sandbox.",
};

export default function ImageMatcherSandboxPage() {
  return <ImageMatcherLab />;
}
