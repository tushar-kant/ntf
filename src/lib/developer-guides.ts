export interface FrameworkSdkGuide {
  id: "nextjs" | "react" | "vue" | "wordpress" | "php" | "vanilla";
  name: string;
  language: string;
  description: string;
  code: string;
}

export function getFrameworkSdkGuides(
  appUrl: string,
  publicProjectId: string
): FrameworkSdkGuide[] {
  const base = appUrl.replace(/\/+$/, "");
  return [
    {
      id: "nextjs",
      name: "Next.js (App Router + TypeScript)",
      language: "tsx",
      description: "Load the SDK via next/script and trigger typed opt-in from a client button.",
      code: `// 1. app/layout.tsx
import Script from "next/script";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script
          src="${base}/sdk.js"
          data-project-id="${publicProjectId}"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}

// 2. components/PushOptInButton.tsx ("use client")
export function PushOptInButton() {
  async function enablePush() {
    const res = await window.NotifyBuff?.subscribe();
    if (!res?.subscribed) {
      await window.NotifyBuff?.reportDiagnostic("OPT_IN_DECLINED", res?.error ?? "Denied");
    }
  }
  return <button onClick={enablePush}>Enable Notifications</button>;
}`,
    },
    {
      id: "react",
      name: "React (Vite / TypeScript)",
      language: "tsx",
      description: "Use a custom React hook to check permission state and subscribe visitors.",
      code: `import { useEffect, useState } from "react";

export function useNotifyBuff() {
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    window.NotifyBuff?.getStatus().then((s) => setSubscribed(s.subscribed));
  }, []);

  async function subscribe() {
    const result = await window.NotifyBuff?.subscribe();
    if (result?.subscribed) setSubscribed(true);
    return result;
  }

  return { subscribed, subscribe };
}`,
    },
    {
      id: "vue",
      name: "Vue 3 (Composition API)",
      language: "vue",
      description: "Include sdk.js in index.html and bind a composable in your Vue component.",
      code: `<script setup lang="ts">
import { ref, onMounted } from "vue";

const subscribed = ref(false);

onMounted(async () => {
  const status = await window.NotifyBuff?.getStatus();
  subscribed.value = Boolean(status?.subscribed);
});

async function handleSubscribe() {
  const res = await window.NotifyBuff?.subscribe();
  subscribed.value = Boolean(res?.subscribed);
}
</script>

<template>
  <button :disabled="subscribed" @click="handleSubscribe">
    {{ subscribed ? "Subscribed" : "Get Push Updates" }}
  </button>
</template>`,
    },
    {
      id: "wordpress",
      name: "WordPress",
      language: "php",
      description: "Enqueue the NotifyBuff SDK in functions.php and upload notifybuff-sw.js to root.",
      code: `<?php
// Add to your child theme's functions.php
add_action("wp_footer", function () {
  echo '<script src="${base}/sdk.js" data-project-id="${publicProjectId}" defer></script>';
});`,
    },
    {
      id: "php",
      name: "PHP / Laravel",
      language: "php",
      description: "Place notifybuff-sw.js in public/ and include sdk.js in your Blade or PHP footer.",
      code: `<!-- resources/views/layouts/app.blade.php (or footer.php) -->
<script
  src="${base}/sdk.js"
  data-project-id="${publicProjectId}"
  defer
></script>

<?php
// Verify NotifyBuff webhook signature in PHP:
$sig = $_SERVER['HTTP_X_NOTIFYBUFF_SIGNATURE'] ?? '';
$raw = file_get_contents('php://input');
$expected = hash_hmac('sha256', $raw, getenv('NOTIFYBUFF_WEBHOOK_SECRET'));
if (!hash_equals($expected, $sig)) { http_response_code(401); exit; }`,
    },
    {
      id: "vanilla",
      name: "Vanilla JavaScript",
      language: "html",
      description: "Drop-in script tag with explicit opt-in button and diagnostic reporting.",
      code: `<script src="${base}/sdk.js" data-project-id="${publicProjectId}" defer></script>
<button id="nb-subscribe">Notify Me</button>
<script>
  document.getElementById("nb-subscribe").addEventListener("click", async () => {
    const result = await window.NotifyBuff.subscribe();
    console.log("NotifyBuff result:", result);
  });
</script>`,
    },
  ];
}

export interface IntegrationRecipe {
  id: "ecommerce" | "blog" | "saas";
  category: string;
  title: string;
  summary: string;
  code: string;
}

export function getIntegrationRecipes(
  appUrl: string,
  publicProjectId: string
): IntegrationRecipe[] {
  const base = appUrl.replace(/\/+$/, "");
  return [
    {
      id: "ecommerce",
      category: "E-commerce",
      title: "Back-in-Stock & Flash Sale Opt-In + Webhook Sync",
      summary:
        "Prompt shoppers on product pages and sync new subscriptions to your CRM via signed webhooks.",
      code: `// 1. Product page opt-in button (client)
async function notifyBackInStock(sku: string) {
  const res = await window.NotifyBuff?.subscribe();
  if (res?.subscribed) {
    await fetch("/api/waitlist", {
      method: "POST",
      body: JSON.stringify({ sku, subscribedAt: Date.now() }),
    });
  }
}

// 2. Verify NotifyBuff webhook in your backend (Node.js)
import crypto from "node:crypto";
export function verifyNotifyBuffWebhook(rawBody: string, signature: string, secret: string) {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}`,
    },
    {
      id: "blog",
      category: "Blogs & Publishers",
      title: "New Article Alert Banner",
      summary:
        "Show a non-intrusive inline card at the bottom of articles so readers opt in after reading.",
      code: `// Place at the end of your article layout
<div class="rounded-xl border p-4">
  <p>Enjoyed this post? Get instant alerts when new guides drop.</p>
  <button onclick="window.NotifyBuff?.subscribe()">
    Subscribe to New Posts
  </button>
</div>
<script src="${base}/sdk.js" data-project-id="${publicProjectId}" defer></script>`,
    },
    {
      id: "saas",
      category: "SaaS Products",
      title: "Workspace Onboarding & Trial Reminder",
      summary:
        "Invite signed-in users to enable browser alerts for build completions, billing alerts, and reports.",
      code: `// Triggered from user's Notification Settings toggle in your SaaS app
export async function toggleWorkspacePush(enabled: boolean) {
  if (enabled) {
    const res = await window.NotifyBuff?.subscribe();
    return Boolean(res?.subscribed);
  }
  const res = await window.NotifyBuff?.unsubscribe();
  return !res?.unsubscribed;
}`,
    },
  ];
}
