"use client";

import { useEffect, useRef, useState } from "react";
import { updateGuide, useGuide, type GuideState } from "@/lib/store/guide-store";
import { readSaveLink, toSaveLink } from "@/lib/store/save-link";

/** Copies a link that carries your progress to another device. */
export function CopySaveLink() {
  const { state, ready } = useGuide();
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const link = ready ? toSaveLink(window.location.origin, state) : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="text-sm">
      <button type="button" onClick={copy} disabled={!ready} className="link font-bold">
        Copy a link to this progress
      </button>
      <p role="status" className="mt-1 text-muted">
        {status === "copied" && "Copied. Open it on your other device to continue there."}
        {status === "idle" && "Open it on your phone or PC to continue there."}
      </p>
      {status === "failed" && (
        <label className="block">
          Your browser blocked copying. Copy it from here instead:
          <input
            readOnly
            value={link}
            onFocus={(event) => event.target.select()}
            className="mt-1 w-full rounded-md bg-ground px-2 py-1 ring-1 ring-line"
          />
        </label>
      )}
    </div>
  );
}

/** Offers to load a save when the page was opened from such a link. */
export function SaveLinkPrompt() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [incoming, setIncoming] = useState<GuideState | null>(null);

  useEffect(() => {
    const check = () => {
      const save = readSaveLink(window.location.hash);
      if (!save) return;
      setIncoming(save);
      dialog.current?.showModal();
      // Take the save out of the address so a reload or a bookmark doesn't bring it back.
      window.history.replaceState(window.history.state, "", window.location.pathname);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  const load = () => {
    if (incoming) updateGuide(() => incoming);
    dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="save-link-title"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl bg-panel p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id="save-link-title" className="text-2xl">
        Load the progress in this link?
      </h2>
      {incoming && (
        <p className="mt-2">
          It has {incoming.beaten.length} battles won, {incoming.caught.length} Pokémon caught and{" "}
          {incoming.team.length} on the team. It replaces whatever is saved on this device.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={load}
          className="min-h-10 rounded-md bg-ink px-4 font-bold text-ground hover:opacity-90"
        >
          Load it
        </button>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-10 rounded-md px-4 font-bold ring-2 ring-line ring-inset hover:ring-link"
        >
          Keep mine
        </button>
      </div>
    </dialog>
  );
}
