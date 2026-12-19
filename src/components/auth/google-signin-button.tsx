"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              width?: number;
              text?: "signin_with" | "signup_with" | "continue_with";
            }
          ) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({
  phone,
  text = "continue_with",
  onError,
}: {
  phone?: string;
  text?: "signin_with" | "signup_with" | "continue_with";
  onError?: (message: string) => void;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phoneRef = useRef(phone);
  const onErrorRef = useRef(onError);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    phoneRef.current = phone;
  }, [phone]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !containerRef.current) return;

    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !containerRef.current) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) {
            onErrorRef.current?.("Google sign-in did not return a credential.");
            return;
          }

          setBusy(true);
          try {
            const res = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                credential: response.credential,
                phone: phoneRef.current?.trim() || undefined,
              }),
            });
            const json = (await res.json()) as {
              success: boolean;
              error?: { message?: string };
            };
            if (!res.ok || !json.success) {
              onErrorRef.current?.(json.error?.message || "Google sign-in failed.");
              return;
            }
            router.push("/dashboard");
            router.refresh();
          } catch {
            onErrorRef.current?.("Network error during Google sign-in.");
          } finally {
            setBusy(false);
          }
        },
      });

      containerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: 360,
        text,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [clientId, router, text]);

  if (!clientId) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="flex min-h-10 items-center justify-center"
      />
      {busy ? (
        <p className="text-center text-xs text-slate-500">
          Completing Google sign-in...
        </p>
      ) : null}
    </div>
  );
}
