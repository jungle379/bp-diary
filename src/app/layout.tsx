import { ClerkProvider } from "@clerk/nextjs";
import { ColorSchemeScript, MantineProvider, mantineHtmlProps } from "@mantine/core";
import type { Metadata } from "next";
import { QueryProvider } from "./providers";
import "@mantine/core/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "からだ日記 | 血圧・食事の記録",
  description: "毎日の血圧、食事、メモを記録する健康管理アプリです。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body>
        <ClerkProvider>
          <MantineProvider>
            <QueryProvider>{children}</QueryProvider>
          </MantineProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
