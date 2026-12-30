// ─── COMPONENT: DeleteAccount ───────────────────────────────────────────────
// "Delete my account" on the profile. Asks them to type DELETE first, then
// removes their sign-in, profile, answers, saved events, host page and the
// events they posted (supabase/schema.sql → delete_my_account). Can't be undone.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export const JUST_DELETED = "nesci-just-deleted";

export default function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      return setError(`Couldn't delete your account: ${error.message}`);
    }
    // One-time note for Home ("Your account … deleted"); the profile page
    // also checks it so it goes Home instead of to the login page
    sessionStorage.setItem(JUST_DELETED, "1");
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="mt-4 w-full text-xs text-muted underline-offset-2 hover:text-pop hover:underline">
        Delete my account
      </button>
    );

  return (
    <section className="mt-6 rounded-3xl border-2 border-pop/40 bg-pop/5 p-5" aria-label="Delete my account">
      <h2 className="font-semibold text-pop">Delete my account</h2>
      <p className="mt-1 text-sm text-ink">
        This permanently deletes your sign-in, your profile and answers (goals, relationship, faith, 5-year vision), your saved events,
        your host page and any events you posted. <strong>It can&apos;t be undone.</strong>
      </p>
      <label className="mt-3 block text-sm text-muted">
        Type <strong className="text-ink">DELETE</strong> to confirm
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="mt-1 w-full rounded-2xl border border-line bg-surface px-4 py-3 text-ink"
          autoComplete="off"
          aria-label="Type DELETE to confirm"
        />
      </label>
      {error && <p className="mt-2 text-sm text-pop">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button
          onClick={remove}
          disabled={typed !== "DELETE" || busy}
          className="flex-1 rounded-full bg-pop px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
        >
          {busy ? "Deleting…" : "Delete everything"}
        </button>
        <button
          onClick={() => {
            setOpen(false);
            setTyped("");
          }}
          className="rounded-full border border-line px-4 py-3 text-sm font-semibold text-ink"
        >
          Keep my account
        </button>
      </div>
    </section>
  );
}
