import { ReauthenticationPage } from "@/features/identity/components/reauthentication-page";
import { Suspense } from "react";
export default function Page() {
  return (
    <Suspense>
      <ReauthenticationPage />
    </Suspense>
  );
}
