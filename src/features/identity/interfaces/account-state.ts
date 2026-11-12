export type AccountState = {
  saving: boolean;
  requestId?: string;
  error?: string;
  notice?: string;
  completed?:
    | "signup"
    | "verify"
    | "forgot-password"
    | "reset-password"
    | "resend";
};
