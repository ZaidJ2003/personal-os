import { ClerkProvider, SignInButton, UserButton, useAuth } from "@clerk/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Aperture } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/button";
import { PrivateWorkspace } from "./PrivateWorkspace";
import type { GetToken } from "./client";

function SignedInWorkspace({ getToken }: { getToken: GetToken }) {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}>
    <PrivateWorkspace getToken={getToken} account={<UserButton />} />
  </QueryClientProvider>;
}

function PrivateSession() {
  const { isLoaded, isSignedIn, sessionId, getToken } = useAuth();
  if (isLoaded && isSignedIn) return <SignedInWorkspace key={sessionId} getToken={getToken} />;

  return (
    <div className="workspace private-gate">
      <main className="gate-content">
        <span className="brand-mark"><Aperture size={23} aria-hidden="true" /></span>
        <h1>Personal OS</h1>
        <p>Sign in to open your private workspace.</p>
        {isLoaded ? <SignInButton mode="modal"><Button>Sign in</Button></SignInButton> :
          <p role="status">Loading sign-in…</p>}
      </main>
    </div>
  );
}

export default function PrivateEntry({ publishableKey }: { publishableKey: string }) {
  return <ClerkProvider publishableKey={publishableKey}>
    <PrivateSession />
  </ClerkProvider>;
}
