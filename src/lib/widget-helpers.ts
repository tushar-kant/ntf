import type { IProjectOptInWidget } from "@/models/Project";

export const DEFAULT_OPT_IN_WIDGET: IProjectOptInWidget = {
  enabled: true,
  style: "bell",
  position: "bottom-right",
  promptText: "Get instant updates & alerts!",
  buttonText: "Allow Notifications",
  accentColor: "#4f46e5",
  delaySeconds: 3,
  repromptHours: 24,
};

export function sanitizeHexColor(color?: string): string {
  if (!color) return DEFAULT_OPT_IN_WIDGET.accentColor;
  const trimmed = color.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed)
    ? trimmed
    : DEFAULT_OPT_IN_WIDGET.accentColor;
}

/**
 * Generates a self-contained 1-file WordPress plugin that serves /notifybuff-sw.js
 * and embeds the NotifyBuff SDK automatically without FTP/cPanel uploads.
 */
export function generateWordPressPluginPhp(
  appUrl: string,
  publicProjectId: string
): string {
  const cleanUrl = appUrl.replace(/\/+$/, "");
  const safeId = publicProjectId.replace(/[^a-zA-Z0-9_-]/g, "");

  return `<?php
/**
 * Plugin Name: NotifyBuff Web Push
 * Description: Zero-config Web Push notifications for WordPress via NotifyBuff.
 * Version: 1.0.0
 */

if (!defined('ABSPATH')) {
  exit;
}

add_action('template_redirect', function () {
  $req = isset($_SERVER['REQUEST_URI']) ? strtok($_SERVER['REQUEST_URI'], '?') : '';
  if ($req === '/notifybuff-sw.js') {
    $res = wp_remote_get('${cleanUrl}/notifybuff-sw.js', array('timeout' => 5));
    if (!is_wp_error($res) && wp_remote_retrieve_response_code($res) === 200) {
      header('Content-Type: application/javascript; charset=utf-8');
      header('Service-Worker-Allowed: /');
      echo wp_remote_retrieve_body($res);
      exit;
    }
  }
});

add_action('wp_footer', function () {
  echo '<script src="${cleanUrl}/sdk.js" data-project-id="${safeId}" defer></script>';
});
`;
}
