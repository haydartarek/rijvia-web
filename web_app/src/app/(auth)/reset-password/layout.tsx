import { generateAuthMetadata } from "../auth-metadata";

export function generateMetadata() {
  return generateAuthMetadata("auth.reset_password_title");
}

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
