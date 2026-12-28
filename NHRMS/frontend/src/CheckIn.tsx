import { useEffect, useRef, useState } from "react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { api } from "./api";
import { Dialog, primary, secondary } from "./ui";
import type { Entry } from "./hrms";

export default function CheckIn({
  close,
  submit,
  mode = "checkin",
}: {
  close: () => void;
  submit: (data: object) => Promise<void>;
  mode?: "checkin" | "checkout";
}) {
  const isOut = mode === "checkout";
  const label = isOut ? "Check out" : "Check in";
  const lower = isOut ? "check-out" : "check-in";
  const [camera, setCamera] = useState(false),
    [photo, setPhoto] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!camera || photo) return;
    let active = true,
      stream: MediaStream | undefined;
    async function open() {
      try {
        const input = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 } },
          audio: false,
        });
        if (!active) {
          input.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = input;
        if (video.current) video.current.srcObject = input;
      } catch {
        if (active) {
          setCamera(false);
          setError("Camera unavailable. Allow camera access or use a passkey.");
        }
      }
    }
    void open();
    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera, photo]);
  function capture() {
    const v = video.current;
    if (!v?.videoWidth) {
      setError("Wait for the camera preview and try again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(640, v.videoWidth);
    canvas.height = Math.round((canvas.width * v.videoHeight) / v.videoWidth);
    canvas.getContext("2d")!.drawImage(v, 0, 0, canvas.width, canvas.height);
    setError("");
    setPhoto(canvas.toDataURL("image/jpeg", 0.86));
  }
  async function confirm() {
    setBusy(true);
    setError("");
    try {
      if (photo) await submit({ method: "camera", photo, ...(isOut ? { action: "checkout" } : {}) });
      else {
        const { register, options } = await api("attendance/options", {});
        const response = register
          ? await startRegistration({ optionsJSON: options })
          : await startAuthentication({ optionsJSON: options });
        await submit({ method: "passkey", response, ...(isOut ? { action: "checkout" } : {}) });
      }
    } catch (e) {
      setError(
        photo && e instanceof Error
          ? e.message
          : `${label} could not be confirmed. Refresh attendance before trying again.`,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={label}
      onClose={() => {
        if (!busy) close();
      }}
    >
      <div className="grid gap-4">
        {camera ? (
          <>
            {photo ? (
              <img
                className="max-h-72 w-full rounded-xl object-contain"
                src={photo}
                alt="Check-in preview"
              />
            ) : (
              <video
                className="max-h-72 w-full rounded-xl bg-navy"
                ref={video}
                muted
                autoPlay
                playsInline
              />
            )}
            <p className="text-muted">
              Your face is compared with your registered photo. Only a matching {lower} is saved
              for HR and company owner review.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                className={secondary}
                disabled={busy}
                onClick={() => {
                  setPhoto("");
                  setCamera(false);
                  setError("");
                }}
              >
                Back
              </button>
              {photo && (
                <button className={secondary} disabled={busy} onClick={() => setPhoto("")}>
                  Retake
                </button>
              )}
              <button className={primary} disabled={busy} onClick={photo ? confirm : capture}>
                {busy ? "Verifying…" : photo ? `Verify face and ${isOut ? "check out" : "check in"}` : "Take photo"}
              </button>
            </div>
          </>
        ) : (
          <>
            <button className={primary} disabled={busy} onClick={confirm}>
              Biometric / passkey {lower}
            </button>
            <p className="text-muted">
              Set up a passkey on first use. Your device may ask for a fingerprint, face scan or
              PIN. ANZEN NID receives no biometric data.
            </p>
            <button
              className={secondary}
              disabled={busy}
              onClick={() => {
                setError("");
                setCamera(true);
              }}
            >
              Camera {lower}
            </button>
            <p className="text-muted">Preview a photo before saving it with your attendance.</p>
          </>
        )}
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}

export function CheckInEvidence({ row }: { row: Entry }) {
  const [photo, setPhoto] = useState(""),
    [error, setError] = useState(false);
  if (!row.verification) return null;
  return (
    <section className="mt-4 rounded-xl bg-canvas p-3">
      <p className="font-semibold">
        Checked in with {row.verification === "camera" ? "camera" : "a verified passkey"}
      </p>
      {row.verification === "camera" &&
        (photo ? (
          <img className="mt-2 max-h-64 rounded-lg" src={photo} alt="Attendance photo" />
        ) : (
          <button
            className={secondary + " mt-2"}
            onClick={async () => {
              try {
                setPhoto((await api("attendance/" + encodeURIComponent(row.id) + "/photo")).photo);
                setError(false);
              } catch {
                setError(true);
              }
            }}
          >
            View check-in photo
          </button>
        ))}
      {error && <p>Photo unavailable.</p>}
    </section>
  );
}
