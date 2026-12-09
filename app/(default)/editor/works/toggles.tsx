"use client";

import { useState, useTransition } from "react";

import type { Work } from "@/lib/works";

import { toggleWorkFlag } from "./action";

// Listeden tek tıkla bayrak çevirme. Yayına alma reddedilirse (eksik alan) neden satırın altında yazılır.
export default function WorkToggles({ work }: { work: Work }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-1.5 sm:justify-items-end">
      <div className={`flex gap-2 ${pending ? "opacity-60" : ""}`}>
        {(
          [
            ["featured", "Öne çıkan"],
            ["published", "Yayında"],
          ] as const
        ).map(([flag, label]) => (
          <label key={flag} className="relative">
            <input
              type="checkbox"
              checked={work[flag]}
              disabled={pending}
              onChange={() =>
                startTransition(async () =>
                  setError(await toggleWorkFlag(work.slug, flag)),
                )
              }
              className="peer absolute size-px opacity-0"
            />
            <span className="inline-flex h-10 cursor-pointer items-center rounded-full bg-body px-4 ease-in-out duration-200 peer-checked:bg-white peer-checked:font-medium peer-checked:text-black peer-focus-visible:ring-4 peer-focus-visible:ring-works">
              {label}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="max-w-[40ch] text-sm text-red-300 sm:text-right">
          {error}
        </p>
      )}
    </div>
  );
}
