import { generateAuthMetadata } from "../auth-metadata";

export function generateMetadata() {
  return generateAuthMetadata("auth.login");
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
