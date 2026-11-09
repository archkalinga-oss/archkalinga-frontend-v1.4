import { ReauthenticationPage } from "@/features/identity/ReauthenticationPage";
import { Suspense } from "react";
export default function Page() {
  return (
    <Suspense>
      <ReauthenticationPage />
    </Suspense>
  );
}
