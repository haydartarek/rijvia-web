import { generateAuthMetadata } from "../auth-metadata";

export function generateMetadata() {
  return generateAuthMetadata("auth.register_title");
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
