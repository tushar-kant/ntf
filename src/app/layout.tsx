import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NotifyBuff — Multi-Tenant Web Push Notifications",
    template: "%s | NotifyBuff",
  },
  description:
    "Connect your website. Build your audience. Send updates. Reliable, privacy-conscious browser push notifications for websites and developers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
