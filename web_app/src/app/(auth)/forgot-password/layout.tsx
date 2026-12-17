import { generateAuthMetadata } from "../auth-metadata";

export function generateMetadata() {
  return generateAuthMetadata("auth.forgot_password_title");
}

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
