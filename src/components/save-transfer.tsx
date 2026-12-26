"use client";

import { useEffect, useRef, useState } from "react";
import { updateGuide, useGuide, type GuideState } from "@/lib/store/guide-store";
import { isSaveLink, readSaveLink, toSaveLink } from "@/lib/store/save-link";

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
  /** The link that opened the page. Its save is null when part of the link is missing. */
  const [link, setLink] = useState<{ save: GuideState | null } | null>(null);

  useEffect(() => {
    const check = () => {
      const { hash, pathname } = window.location;
      if (!isSaveLink(hash)) return;
      setLink({ save: readSaveLink(hash) });
      // Take the save out of the address so a reload or a bookmark doesn't bring it back.
      window.history.replaceState(window.history.state, "", pathname);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  useEffect(() => {
    if (link && !dialog.current?.open) dialog.current?.showModal();
  }, [link]);

  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-labelledby="save-link-title"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl bg-panel p-6 text-ink backdrop:bg-black/50"
    >
      {link?.save && <LoadSave save={link.save} onDone={close} />}
      {link && !link.save && <IncompleteLink onDone={close} />}
    </dialog>
  );
}

function LoadSave({ save, onDone }: { save: GuideState; onDone: () => void }) {
  const wins = save.beaten.length;
  const load = () => {
    updateGuide(() => save);
    onDone();
  };
  return (
    <>
      <h2 id="save-link-title" className="text-2xl">
        Load the progress in this link?
      </h2>
      <p className="mt-2">
        It has {wins} {wins === 1 ? "battle" : "battles"} won, {save.caught.length} Pokémon caught
        and {save.team.length} on the team. It replaces whatever is saved on this device.
      </p>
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
          onClick={onDone}
          className="min-h-10 rounded-md px-4 font-bold ring-2 ring-line ring-inset hover:ring-link"
        >
          Keep mine
        </button>
      </div>
    </>
  );
}

function IncompleteLink({ onDone }: { onDone: () => void }) {
  return (
    <>
      <h2 id="save-link-title" className="text-2xl">
        This link is incomplete
      </h2>
      <p className="mt-2">
        Part of it was cut off on the way, so nothing was loaded. Copy it again on your other device
        and open the whole link.
      </p>
      <button
        type="button"
        onClick={onDone}
        className="mt-5 min-h-10 rounded-md bg-ink px-4 font-bold text-ground hover:opacity-90"
      >
        Close
      </button>
    </>
  );
}
