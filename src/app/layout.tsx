import type { Metadata } from "next";

import { SidebarProvider } from "../context/SidebarContext";
import { DataProvider } from "../context/DataContext";
import { CloudSyncProvider } from "../context/CloudSyncContext";
import { ThemeProvider } from "../context/ThemeContext";
import { NotificationProvider } from "../context/NotificationContext";
import Sidebar from "../components/Sidebar";
import MainContentWrapper from "../components/MainContentWrapper";
import ClientLayoutWrapper from "@/components/ClientLayoutWrapper";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Study",
  description: "Gerencie seus estudos de forma eficiente",
  icons: {
    icon: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className="study-pixel-app antialiased"
      >
        <div className="h-8 w-full draggable-region" />
        <Providers>
          <SidebarProvider>
            <NotificationProvider>
              <ThemeProvider>
                <DataProvider>
                  <CloudSyncProvider>
                    <Sidebar />
                    <MainContentWrapper>
                      <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
                    </MainContentWrapper>
                  </CloudSyncProvider>
                </DataProvider>
              </ThemeProvider>
            </NotificationProvider>
          </SidebarProvider>
        </Providers>
      </body>
    </html>
  );
}
