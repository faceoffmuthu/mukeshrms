import { useEffect, useRef, useState } from "react";
type Identity = {
  initialize: (options: {
    client_id: string;
    callback: (result: { credential: string }) => void;
  }) => void;
  renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
};
let sdk: Promise<Identity> | undefined;
function load() {
  return (sdk ??= new Promise<Identity>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () =>
      resolve((window as unknown as { google: { accounts: { id: Identity } } }).google.accounts.id);
    script.onerror = () => {
      sdk = undefined;
      reject();
    };
    document.head.appendChild(script);
  }));
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.9 11.9 0 0 0 12 0 12 12 0 0 0 1.2 6.6l4 3.1c1-2.9 3.7-5 6.8-5Z"
      />
    </svg>
  );
}

export default function GoogleLogin({
  clientId,
  login,
}: {
  clientId: string;
  login: (credential: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const current = useRef(login);
  current.current = login;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!clientId) return;
    let active = true;
    load()
      .then((identity) => {
        if (!active || !root.current) return;
        identity.initialize({
          client_id: clientId,
          callback: (result) => {
            if (active) current.current(result.credential);
          },
        });
        identity.renderButton(root.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(480, root.current.clientWidth || 400),
        });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      root.current?.replaceChildren();
    };
  }, [clientId]);
  return (
    <div className="mt-5 grid gap-3 text-center">
      <div className="flex items-center gap-3 text-[11px] font-bold tracking-[.12em] text-muted uppercase">
        <hr className="flex-1 border-line" />
        or
        <hr className="flex-1 border-line" />
      </div>
      {clientId && !failed && (
        <div
          ref={root}
          className="flex min-h-11 w-full justify-center overflow-hidden rounded-full"
        />
      )}
      {(!clientId || failed) && (
        <>
          <button
            type="button"
            disabled
            className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[#ECEEF7] bg-white px-5 py-2.5 text-sm font-semibold text-ink shadow-[0_6px_18px_rgba(87,75,158,0.06)] opacity-75 dark:border-line dark:bg-[#1B1D33] dark:text-[#EEF0FA]"
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
          <span className="text-xs text-muted">
            {failed
              ? "Google is unavailable. Try password login."
              : "Google sign-in requires administrator setup."}
          </span>
        </>
      )}
    </div>
  );
}
