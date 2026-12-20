import type { IntegrationFramework } from "@/models/Project";

export const TEST_PUSH_MAX_PER_PROJECT = 20;

export interface OnboardingStepMeta {
  step: number;
  title: string;
  shortTitle: string;
  estimatedMinutes: number;
  description: string;
}

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
  {
    step: 1,
    title: "Add your website",
    shortTitle: "Website",
    estimatedMinutes: 1,
    description: "Enter your website name and URL. We auto-detect the domain and HTTPS status.",
  },
  {
    step: 2,
    title: "Choose integration method",
    shortTitle: "Framework",
    estimatedMinutes: 0.5,
    description: "Pick your stack so we can tailor the exact files and code snippets.",
  },
  {
    step: 3,
    title: "Install NotifyBuff",
    shortTitle: "Install SDK",
    estimatedMinutes: 2,
    description: "Add the service worker and paste the copy-ready SDK snippet into your site.",
  },
  {
    step: 4,
    title: "Verify integration",
    shortTitle: "Verify",
    estimatedMinutes: 1,
    description: "Run the automatic setup checker to validate HTTPS, VAPID, service worker, and SDK.",
  },
  {
    step: 5,
    title: "Send a test notification",
    shortTitle: "Test Push",
    estimatedMinutes: 0.5,
    description: "Trigger a free test notification (0 credits used) to confirm live delivery.",
  },
  {
    step: 6,
    title: "Launch your first campaign",
    shortTitle: "Launch",
    estimatedMinutes: 1,
    description: "Send or save a welcome notification using our ready-made template.",
  },
];

export interface FrameworkOption {
  id: IntegrationFramework;
  name: string;
  badge: string;
  summary: string;
}

export const INTEGRATION_FRAMEWORKS: FrameworkOption[] = [
  {
    id: "wordpress",
    name: "WordPress",
    badge: "No-Code Plugin",
    summary: "1-file WordPress plugin or paste snippet in Header/Footer.",
  },
  {
    id: "nextjs",
    name: "Next.js",
    badge: "Recommended",
    summary: "App Router or Pages Router using next/script and /public.",
  },
  {
    id: "react",
    name: "React (Vite / CRA)",
    badge: "SPA",
    summary: "index.html + public/notifybuff-sw.js setup.",
  },
  {
    id: "vue",
    name: "Vue 3 / Nuxt",
    badge: "SPA / SSR",
    summary: "public/notifybuff-sw.js + script tag in index.html or Nuxt head.",
  },
  {
    id: "php",
    name: "PHP / Laravel",
    badge: "Server",
    summary: "notifybuff-sw.js in public/ and script tag in your shared footer.",
  },
  {
    id: "shopify",
    name: "Shopify",
    badge: "E-commerce",
    summary: "Add snippet in theme.liquid and host SW via app proxy / root.",
  },
  {
    id: "html",
    name: "Plain HTML / JS",
    badge: "Universal",
    summary: "Zero-build script tag before </body>.",
  },
  {
    id: "other",
    name: "Other frameworks",
    badge: "Custom",
    summary: "SvelteKit, Django, Ruby on Rails, or custom backends.",
  },
];

export function getFrameworkLabel(framework?: string): string {
  const found = INTEGRATION_FRAMEWORKS.find((f) => f.id === framework);
  return found ? found.name : "Next.js";
}

export interface ParsedWebsiteUrl {
  valid: boolean;
  domain: string;
  hasExplicitProtocol: boolean;
  isHttps: boolean;
  isLocalhost: boolean;
  normalizedUrl: string;
  warning?: string;
}

/**
 * Parses a user-entered website URL or hostname into a normalized domain
 * and detects HTTPS / localhost status for immediate UI feedback.
 */
export function parseWebsiteInput(rawInput: string): ParsedWebsiteUrl {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      domain: "",
      hasExplicitProtocol: false,
      isHttps: false,
      isLocalhost: false,
      normalizedUrl: "",
    };
  }

  const hasExplicitProtocol = /^https?:\/\//i.test(trimmed);
  const candidate = hasExplicitProtocol ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname.toLowerCase();
    const isLocalhost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.endsWith(".localhost");
    const isHttps = parsed.protocol === "https:" || (!hasExplicitProtocol && !isLocalhost);
    const domain = parsed.port ? `${hostname}:${parsed.port}` : hostname;

    if (!hostname || (!isLocalhost && !hostname.includes("."))) {
      return {
        valid: false,
        domain: "",
        hasExplicitProtocol,
        isHttps: false,
        isLocalhost,
        normalizedUrl: "",
        warning: "Enter a valid domain like example.com or https://example.com.",
      };
    }

    let warning: string | undefined;
    if (hasExplicitProtocol && parsed.protocol === "http:" && !isLocalhost) {
      warning =
        "Web Push requires HTTPS in production. Make sure your live site serves over https://.";
    }

    return {
      valid: true,
      domain,
      hasExplicitProtocol,
      isHttps,
      isLocalhost,
      normalizedUrl: `${isLocalhost && parsed.protocol === "http:" ? "http" : "https"}://${domain}`,
      warning,
    };
  } catch {
    return {
      valid: false,
      domain: "",
      hasExplicitProtocol,
      isHttps: false,
      isLocalhost: false,
      normalizedUrl: "",
      warning: "Could not parse URL. Try something like https://yourstore.com.",
    };
  }
}

export interface FrameworkSnippet {
  installCommandLabel?: string;
  installCommand?: string;
  swPathNote: string;
  codeTitle: string;
  codeSnippet: string;
  steps: string[];
}

export function getFrameworkInstructions(
  framework: IntegrationFramework,
  appUrl: string,
  publicProjectId: string
): FrameworkSnippet {
  const cleanAppUrl = appUrl.replace(/\/+$/, "");
  const swUrl = `${cleanAppUrl}/notifybuff-sw.js`;
  const sdkUrl = `${cleanAppUrl}/sdk.js`;

  switch (framework) {
    case "nextjs":
      return {
        installCommandLabel: "1. Copy the Service Worker into your public/ folder",
        installCommand: `curl -sL "${swUrl}" -o public/notifybuff-sw.js`,
        swPathNote: "Must be served at https://yourdomain.com/notifybuff-sw.js",
        codeTitle: "2. Add NotifyBuff SDK to app/layout.tsx",
        codeSnippet: `import Script from "next/script";

// Inside your RootLayout JSX:
<Script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  strategy="afterInteractive"
/>`,
        steps: [
          "Download or copy notifybuff-sw.js into your project's public/ directory.",
          "Add the <Script> tag above to app/layout.tsx (or pages/_app.tsx).",
          "Deploy or run your dev server, then click Verify Integration in Step 4.",
        ],
      };

    case "react":
      return {
        installCommandLabel: "1. Copy the Service Worker into public/",
        installCommand: `curl -sL "${swUrl}" -o public/notifybuff-sw.js`,
        swPathNote: "Vite & CRA serve files in public/ at your site root.",
        codeTitle: "2. Add the script tag to public/index.html (or index.html)",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Save notifybuff-sw.js inside your public/ folder.",
          "Paste the <script> tag before </body> in index.html.",
          "Rebuild or start Vite/CRA and run the automatic setup checker.",
        ],
      };

    case "vue":
      return {
        installCommandLabel: "1. Copy the Service Worker into public/",
        installCommand: `curl -sL "${swUrl}" -o public/notifybuff-sw.js`,
        swPathNote: "Vue / Nuxt serves files in public/ at your site root.",
        codeTitle: "2. Add the script tag to index.html (or nuxt.config head)",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Save notifybuff-sw.js inside your public/ folder.",
          "Paste the <script> tag before </body> in index.html (or Nuxt app.head).",
          "Deploy or run your dev server and run Verify Integration.",
        ],
      };

    case "php":
      return {
        installCommandLabel: "1. Copy the Service Worker into your public/ or web root",
        installCommand: `curl -sL "${swUrl}" -o public/notifybuff-sw.js`,
        swPathNote: "Must be served at https://yourdomain.com/notifybuff-sw.js",
        codeTitle: "2. Add to your shared layout (app.blade.php or footer.php)",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Upload notifybuff-sw.js to your public/ (Laravel) or htdocs/ (plain PHP) folder.",
          "Paste the <script> tag right before </body> in your shared layout or footer.",
          "Run the automatic setup checker in Step 4 to confirm everything is live.",
        ],
      };

    case "wordpress":
      return {
        swPathNote: "Place notifybuff-sw.js in your WordPress root (public_html/).",
        codeTitle: "Add to Theme Header/Footer (e.g., WPCode plugin or footer.php)",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Download notifybuff-sw.js and upload it to your WordPress root directory (same folder as wp-config.php).",
          "In WP Admin, open Appearance → Theme File Editor (or WPCode) and paste the snippet before </body>.",
          "Clear any page cache (WP Rocket / Cloudflare) and run Verify Integration.",
        ],
      };

    case "shopify":
      return {
        swPathNote:
          "Shopify themes cannot host root .js files directly without an App Proxy; use your custom storefront or proxy /notifybuff-sw.js.",
        codeTitle: "Paste before </body> in Online Store → Themes → Edit code → theme.liquid",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Open Shopify Admin → Online Store → Themes → Edit code → layout/theme.liquid.",
          "Paste the <script> snippet right before the closing </body> tag and Save.",
          "Ensure /notifybuff-sw.js resolves on your domain (via Cloudflare Worker or App Proxy).",
        ],
      };

    case "html":
      return {
        installCommandLabel: "1. Download notifybuff-sw.js to your web root",
        installCommand: `curl -sL "${swUrl}" -o notifybuff-sw.js`,
        swPathNote: "Must be accessible at /notifybuff-sw.js on your domain.",
        codeTitle: "2. Paste before </body> in your HTML pages",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Place notifybuff-sw.js in the root folder of your static site.",
          "Paste the <script> tag before </body> on pages where you want visitors to opt in.",
          "Publish your changes and run the automatic setup checker.",
        ],
      };

    case "other":
    default:
      return {
        installCommandLabel: "1. Serve notifybuff-sw.js from your site root",
        installCommand: `curl -sL "${swUrl}" -o notifybuff-sw.js`,
        swPathNote: "Ensure GET /notifybuff-sw.js returns 200 OK with application/javascript.",
        codeTitle: "2. Embed the NotifyBuff SDK snippet",
        codeSnippet: `<script
  src="${sdkUrl}"
  data-project-id="${publicProjectId}"
  defer
></script>`,
        steps: [
          "Serve notifybuff-sw.js at the root of your domain (/notifybuff-sw.js).",
          "Include the <script> tag in your base HTML template.",
          "Run the automatic setup checker in Step 4 to confirm everything is live.",
        ],
      };
  }
}
