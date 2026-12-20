export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoLandingPageData {
  slug: string;
  badge: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  heroSubtitle: string;
  previewDefaults: {
    siteName: string;
    title: string;
    body: string;
  };
  steps: Array<{
    title: string;
    detail: string;
  }>;
  codeTitle: string;
  codeSnippet: string;
  limitations: string[];
  comparisonRows?: Array<{
    dimension: string;
    webPush: string;
    alternative: string;
  }>;
  faqs: SeoFaqItem[];
}

export const SEO_LANDING_PAGES: SeoLandingPageData[] = [
  {
    slug: "web-push-for-nextjs",
    badge: "Next.js Integration",
    title: "Web Push Notifications for Next.js (App Router & Pages)",
    metaTitle: "Web Push Notifications for Next.js — Setup Guide & SDK",
    metaDescription:
      "Add browser push notifications to your Next.js App Router or Pages Router app in minutes with next/script, TypeScript types, and 500 free monthly credits.",
    heroSubtitle:
      "Connect your Next.js app with a single <Script> tag, a root service worker in public/, and full TypeScript support—without managing VAPID servers or push queues.",
    previewDefaults: {
      siteName: "Next.js SaaS",
      title: "Your export is ready",
      body: "Click to download your Q4 analytics report.",
    },
    steps: [
      {
        title: "Add notifybuff-sw.js to public/",
        detail:
          "Place the NotifyBuff service worker in public/notifybuff-sw.js so Next.js serves it from your root origin.",
      },
      {
        title: "Load sdk.js with next/script",
        detail:
          'Add <Script src=".../sdk.js" data-project-id="nb_..." strategy="afterInteractive" /> in app/layout.tsx.',
      },
      {
        title: "Trigger opt-in on user click",
        detail:
          "Call window.NotifyBuff?.subscribe() from a button click rather than auto-prompting on page load.",
      },
    ],
    codeTitle: "app/layout.tsx",
    codeSnippet: `import Script from "next/script";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script
          src="https://notifybuff.com/sdk.js"
          data-project-id="nb_your_project_id"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}`,
    limitations: [
      "Localhost works over HTTP for testing, but production Web Push requires HTTPS.",
      "iOS Safari only supports Web Push when the visitor adds your Next.js app to their Home Screen (iOS 16.4+).",
      "Accepted push delivery means the browser push service accepted the payload—not a guarantee the device was online.",
    ],
    faqs: [
      {
        question: "Does NotifyBuff work with Next.js App Router and Server Components?",
        answer:
          "Yes. Load the script in your RootLayout using next/script and call window.NotifyBuff.subscribe() inside any Client Component.",
      },
      {
        question: "Are TypeScript definitions included?",
        answer:
          "Yes, you can download notifybuff.d.ts directly from the NotifyBuff Developer Hub.",
      },
    ],
  },
  {
    slug: "web-push-for-wordpress",
    badge: "WordPress",
    title: "Lightweight Web Push Notifications for WordPress",
    metaTitle: "Web Push Notifications for WordPress (No Heavy Plugin)",
    metaDescription:
      "Send browser push notifications from WordPress without bloated plugins slowing down your site. 500 free monthly credits and instant setup.",
    heroSubtitle:
      "Keep your WordPress site fast. Add one deferred script tag and a static service worker file—no heavy PHP cron jobs or database bloat.",
    previewDefaults: {
      siteName: "WP Magazine",
      title: "New Guide Published",
      body: "10 ways to speed up WordPress Core Web Vitals in 2026.",
    },
    steps: [
      {
        title: "Download & activate the 1-file WordPress plugin",
        detail:
          "Download notifybuff-web-push.php from Guided Setup or Website Setup, upload it in WP Plugins, and paste your Project ID.",
      },
      {
        title: "Enable the no-code opt-in bell",
        detail:
          "Customize your floating bell or banner inside NotifyBuff Widget Builder—no JavaScript or child theme edits required.",
      },
      {
        title: "Verify domain & send",
        detail:
          "Verify ownership via DNS TXT or .well-known file and launch your first post alert.",
      },
    ],
    codeTitle: "functions.php (Child Theme)",
    codeSnippet: `<?php
add_action("wp_footer", function () {
  echo '<script src="https://notifybuff.com/sdk.js" data-project-id="nb_your_project_id" defer></script>';
});`,
    limitations: [
      "Full-page caching plugins (WP Rocket, LiteSpeed, Cloudflare) should not cache /notifybuff-sw.js with an HTML 404.",
      "Safari on macOS/iOS requires explicit user gesture (button click) to trigger permission.",
    ],
    faqs: [
      {
        question: "Will NotifyBuff slow down my WordPress site?",
        answer:
          "No. The SDK loads with defer and runs asynchronously without touching your WordPress MySQL database.",
      },
    ],
  },
  {
    slug: "web-push-for-shopify",
    badge: "Shopify",
    title: "Web Push Notifications for Shopify Stores",
    metaTitle: "Shopify Web Push Notifications — Cart & Flash Sale Alerts",
    metaDescription:
      "Re-engage Shopify shoppers with browser push notifications for flash sales and restocks using pay-as-you-go credits.",
    heroSubtitle:
      "Reach shoppers directly on desktop and mobile browsers without paying per-seat SaaS markups. Start with 500 free monthly credits.",
    previewDefaults: {
      siteName: "Your Shopify Store",
      title: "Weekend Flash Sale: 25% Off",
      body: "Use code WEEKEND25 at checkout before midnight.",
    },
    steps: [
      {
        title: "Edit theme.liquid",
        detail:
          "Open Online Store → Themes → Edit code → layout/theme.liquid and paste the SDK snippet before </body>.",
      },
      {
        title: "Expose /notifybuff-sw.js on your domain",
        detail:
          "Serve the service worker at /notifybuff-sw.js via a Cloudflare Worker or Shopify App Proxy.",
      },
      {
        title: "Add a Restock / VIP Deals opt-in button",
        detail:
          "Trigger window.NotifyBuff.subscribe() when shoppers click 'Notify me on restock'.",
      },
    ],
    codeTitle: "layout/theme.liquid",
    codeSnippet: `<script
  src="https://notifybuff.com/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
    limitations: [
      "Standard Shopify themes do not serve arbitrary root .js files natively—you need an App Proxy or edge worker (like Cloudflare) to serve /notifybuff-sw.js.",
      "Browsers require HTTPS, which Shopify provides by default on custom domains.",
    ],
    faqs: [
      {
        question: "How are credits billed for Shopify campaigns?",
        answer:
          "1 credit per accepted push delivery. Expired or unsubscribed endpoints are automatically refunded.",
      },
    ],
  },
  {
    slug: "web-push-for-ecommerce",
    badge: "E-commerce",
    title: "E-commerce Web Push for Flash Sales & Restock Alerts",
    metaTitle: "E-commerce Web Push Notifications — Restocks & Flash Sales",
    metaDescription:
      "Drive repeat store visits with browser push notifications. Honest accepted-to-click analytics, action buttons, and pay-as-you-go credits.",
    heroSubtitle:
      "Announce limited-time drops, back-in-stock items, and seasonal sales with rich hero images and clickable CTA buttons.",
    previewDefaults: {
      siteName: "Urban Sneakers",
      title: "Back in Stock: Runner Pro",
      body: "Your size is available again—limited pairs left.",
    },
    steps: [
      {
        title: "Embed SDK on product & checkout pages",
        detail:
          "Add NotifyBuff to your storefront and offer a 'Notify me of price drops' button.",
      },
      {
        title: "Compose with Hero Images & Action Buttons",
        detail:
          "Use the Visual Campaign Studio to preview desktop & mobile cards with 'Shop Now' CTA buttons.",
      },
      {
        title: "Track Accepted-to-Click CTR",
        detail:
          "Measure real click-through rates and automatically clean up 410/404 expired subscriptions.",
      },
    ],
    codeTitle: "Product Page Opt-In Handler",
    codeSnippet: `document.getElementById("restock-btn")?.addEventListener("click", async () => {
  const res = await window.NotifyBuff?.subscribe();
  if (res?.subscribed) {
    alert("We will notify you when this item restocks!");
  }
});`,
    limitations: [
      "Web Push does not replace transactional order receipts sent by email.",
      "High-frequency promotional blasts can cause users to revoke browser permission; keep frequency respectful.",
    ],
    faqs: [
      {
        question: "Do I pay for expired subscribers?",
        answer:
          "No. NotifyBuff reserves credits before sending and automatically refunds any 404/410 expired or failed deliveries.",
      },
    ],
  },
  {
    slug: "web-push-for-blogs",
    badge: "Blogs & Publishers",
    title: "Web Push Notifications for Blogs & Newsletters",
    metaTitle: "Blog Web Push Notifications — Grow Repeat Readers",
    metaDescription:
      "Bring readers back to new articles with instant browser notifications. Privacy-safe, no email address required.",
    heroSubtitle:
      "Let readers subscribe in one click without handing over their email address—ideal for tutorials, newsrooms, and independent blogs.",
    previewDefaults: {
      siteName: "DevNotes Blog",
      title: "New Post: Mastering Web Push",
      body: "Read our 5-minute deep dive on VAPID and Service Workers.",
    },
    steps: [
      {
        title: "Add an inline opt-in banner below articles",
        detail:
          "Ask readers to subscribe right after they finish a post—when intent is highest.",
      },
      {
        title: "Send article alerts from Campaign Studio",
        detail:
          "Include the article headline, summary, and direct URL.",
      },
      {
        title: "Monitor subscriber growth & CTR",
        detail:
          "Track 7/30/90-day subscriber growth and browser/device breakdown.",
      },
    ],
    codeTitle: "Inline Reader Opt-In",
    codeSnippet: `<div class="reader-cta">
  <p>Get notified when we publish new guides.</p>
  <button onclick="window.NotifyBuff?.subscribe()">Subscribe via Push</button>
</div>`,
    limitations: [
      "Readers in Incognito/Private browsing cannot subscribe to Web Push.",
      "Subscribers who clear browser site data will expire and be cleaned up automatically.",
    ],
    faqs: [
      {
        question: "Is Web Push privacy-friendly for readers?",
        answer:
          "Yes. NotifyBuff stores an encrypted push endpoint—no email, phone number, or personal identity is required.",
      },
    ],
  },
  {
    slug: "web-push-vs-email",
    badge: "Honest Comparison",
    title: "Web Push vs. Email: Which Channel Should You Use?",
    metaTitle: "Web Push vs Email Notifications — Honest Comparison",
    metaDescription:
      "Compare Web Push and Email across opt-in friction, delivery speed, visibility, and limitations to choose the right channel.",
    heroSubtitle:
      "Web Push and Email solve different problems. Here is an honest breakdown of where each shines—and where each falls short.",
    previewDefaults: {
      siteName: "NotifyBuff",
      title: "Time-Sensitive Update",
      body: "Web Push reaches active browsers in seconds without an inbox.",
    },
    steps: [
      {
        title: "Use Web Push for urgency & low-friction opt-in",
        detail:
          "Visitors subscribe with 1 click—no email typing—and receive alerts immediately while browsing.",
      },
      {
        title: "Use Email for long-form & receipts",
        detail:
          "Invoices, onboarding guides, and searchable archives belong in email.",
      },
    ],
    codeTitle: "Web Push Delivery Example",
    codeSnippet: `// Trigger an instant Web Push notification via NotifyBuff
await window.NotifyBuff?.trackEvent("flash_sale_started");`,
    comparisonRows: [
      {
        dimension: "Opt-in friction",
        webPush: "1-click browser permission (no form)",
        alternative: "Requires typing email + often double opt-in",
      },
      {
        dimension: "Delivery speed",
        webPush: "Near-instant to online browsers",
        alternative: "Subject to spam filters & Promotions tab",
      },
      {
        dimension: "Message length",
        webPush: "Short title + 240-char body + image",
        alternative: "Long-form HTML, attachments, searchable",
      },
      {
        dimension: "iOS support",
        webPush: "Requires Add to Home Screen (PWA)",
        alternative: "Native Mail app on all devices",
      },
    ],
    limitations: [
      "Web Push notifications disappear once dismissed and cannot be searched like an inbox.",
      "Push delivery depends on the subscriber's browser/OS being online within the TTL window.",
    ],
    faqs: [
      {
        question: "Does NotifyBuff focus exclusively on Web Push?",
        answer:
          "Yes. NotifyBuff is purpose-built for fast, reliable Web Push notifications with VAPID encryption, audience tagging, and automated triggers.",
      },
    ],
  },
  {
    slug: "web-push-api",
    badge: "Developer API",
    title: "Web Push API, VAPID Encryption & Webhooks for Developers",
    metaTitle: "Web Push API & Typed SDK for Developers — NotifyBuff",
    metaDescription:
      "Integrate Web Push with per-project AES-256-GCM VAPID keys, TypeScript definitions, HMAC webhooks, API logs, and a sandbox project.",
    heroSubtitle:
      "Skip building VAPID key management, retry queues, and 410 cleanup workers. Use NotifyBuff's typed browser SDK, webhooks, and sandbox.",
    previewDefaults: {
      siteName: "Dev API",
      title: "Build #482 Deployed",
      body: "Production deployment succeeded in 42s.",
    },
    steps: [
      {
        title: "Create a Sandbox Project",
        detail:
          "Spin up an isolated sandbox in the Developer Hub to test on localhost:3000 without touching production subscribers.",
      },
      {
        title: "Configure HMAC-SHA256 Webhooks",
        detail:
          "Subscribe to subscription.created and campaign.completed events verified via X-NotifyBuff-Signature.",
      },
      {
        title: "Inspect API Logs & SDK Diagnostics",
        detail:
          "Search request logs by status code, endpoint, and timestamp.",
      },
    ],
    codeTitle: "Verify Webhook Signature (Node.js)",
    codeSnippet: `import crypto from "node:crypto";

export function verifyWebhook(rawBody: string, sig: string, secret: string) {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}`,
    limitations: [
      "Browsers enforce strict same-origin rules for service workers—notifybuff-sw.js must be hosted on your domain.",
      "Public REST campaign triggers via secretKey (nbsk_...) are scheduled for Milestone 12.",
    ],
    faqs: [
      {
        question: "How are VAPID private keys stored?",
        answer:
          "Every project gets its own VAPID key pair, with the private key encrypted at rest using AES-256-GCM.",
      },
    ],
  },
  {
    slug: "free-web-push-notification-demo",
    badge: "Interactive Demo",
    title: "Free Web Push Notification Demo & Live Tester",
    metaTitle: "Free Web Push Notification Demo — Test Live in Browser",
    metaDescription:
      "Try a real browser push notification in seconds. Test opt-in, desktop/mobile previews, and click tracking free with NotifyBuff.",
    heroSubtitle:
      "See exactly how NotifyBuff works before signing up. Customize the preview below or open our live browser demo to trigger a real notification.",
    previewDefaults: {
      siteName: "NotifyBuff Demo",
      title: "Live Push Test",
      body: "Click to see how NotifyBuff tracks accepted deliveries and clicks.",
    },
    steps: [
      {
        title: "Customize the live preview",
        detail: "Edit the title and message below to see how it renders.",
      },
      {
        title: "Try the real browser demo",
        detail:
          "Open /demo to subscribe your own browser and receive a real Web Push notification.",
      },
    ],
    codeTitle: "Trigger Opt-In in Console",
    codeSnippet: `// On any page with NotifyBuff SDK loaded:
await window.NotifyBuff.subscribe();`,
    limitations: [
      "Your browser must allow notifications (not in Incognito/Private mode).",
      "On macOS/Windows, ensure Do Not Disturb / Focus Assist is off to see the OS toast.",
    ],
    faqs: [
      {
        question: "Is there a free plan after testing?",
        answer:
          "Yes! Every account receives 500 free credits renewed on the 1st of each UTC month, plus 20 free test-mode pushes per project.",
      },
    ],
  },
];

export function getSeoPageBySlug(slug: string): SeoLandingPageData | undefined {
  return SEO_LANDING_PAGES.find((p) => p.slug === slug);
}

export const CAMPAIGN_TEMPLATES = [
  {
    category: "E-commerce",
    name: "Weekend Flash Sale",
    title: "⚡ 25% Off Everything — Ends Sunday",
    body: "Use code WEEKEND25 at checkout. Free shipping on orders over ₹999.",
  },
  {
    category: "E-commerce",
    name: "Back in Stock Alert",
    title: "🎉 Back in Stock: Your Saved Item",
    body: "Limited inventory just arrived. Grab yours before it sells out again.",
  },
  {
    category: "Blogs & Media",
    name: "New Tutorial Published",
    title: "📘 New Guide: Production Web Push Architecture",
    body: "Learn how VAPID encryption, service workers, and retry queues work together.",
  },
  {
    category: "SaaS",
    name: "Feature Launch",
    title: "🚀 New: Visual Campaign Studio is Live",
    body: "Preview desktop & mobile push notifications and schedule sends in one place.",
  },
  {
    category: "SaaS",
    name: "Trial Reminder",
    title: "⏰ 3 Days Left in Your Pro Trial",
    body: "Top up pay-as-you-go credits anytime—your purchased credits never expire.",
  },
];

export const TROUBLESHOOTING_GUIDES = [
  {
    issue: "Service worker registration failed (404)",
    cause: "notifybuff-sw.js is missing from your site root or returning an HTML 404.",
    fix: "Place notifybuff-sw.js in your public/ (or web root) folder so GET /notifybuff-sw.js returns HTTP 200 with JavaScript.",
  },
  {
    issue: "Notification permission blocked or unsupported",
    cause: "Site is served over HTTP (not HTTPS), or visitor is in Incognito/Private mode.",
    fix: "Enable HTTPS in production. For local dev, localhost and 127.0.0.1 are allowed.",
  },
  {
    issue: "iOS Safari visitors don't see the prompt",
    cause: "Apple requires Web Push sites to be installed as a Home Screen PWA (iOS 16.4+).",
    fix: "Show a brief 'Tap Share → Add to Home Screen' hint for iOS Safari users.",
  },
  {
    issue: "410 Gone / 404 Not Found in Delivery Diagnostics",
    cause: "The subscriber revoked permission or cleared browser data.",
    fix: "No action needed—NotifyBuff marks these expired automatically and refunds unused credits.",
  },
];

export const ILLUSTRATIVE_BENCHMARKS = [
  {
    vertical: "E-commerce Storefront (Illustrative)",
    metric: "3.5% – 6.2% accepted-to-click CTR",
    note: "Best results with back-in-stock alerts and 1–2 action buttons rather than daily blasts.",
  },
  {
    vertical: "Tech Blog / Publisher (Illustrative)",
    metric: "2.8% – 5.0% accepted-to-click CTR",
    note: "Inline opt-in cards below articles convert better than immediate popups on page load.",
  },
  {
    vertical: "B2B SaaS App (Illustrative)",
    metric: "5.0% – 9.0% accepted-to-click CTR",
    note: "Event-triggered notifications (exports ready, build alerts) outperform generic announcements.",
  },
];
