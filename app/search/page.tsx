export const dynamic = 'force-dynamic'

import { Suspense } from "react";
import { PlatformAppShell } from '@/components/PlatformAppShell';
import SearchPageClient from "./SearchPageClient";

export default function SearchPage() {
  return (
    <PlatformAppShell>
      <Suspense
        fallback={
          <div className="platform-panel rounded-[2rem] p-10 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading search...</p>
          </div>
        }
      >
        <SearchPageClient />
      </Suspense>
    </PlatformAppShell>
  );
}
