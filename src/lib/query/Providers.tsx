"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useState, type ReactNode } from "react";
import { makePersister, makeQueryClient } from "./client";
import { startOutboxDrain } from "@/lib/offline/outbox";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => makeQueryClient());
  const [persister] = useState(() => makePersister());

  if (!persister) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 * 30 }}
      onSuccess={() => {
        startOutboxDrain(client);
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
