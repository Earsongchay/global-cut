import { Geist, Geist_Mono, Kantumruy_Pro } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { UnitProvider } from "@/lib/cut/unit-provider"
import { I18nProvider } from "@/lib/i18n/provider"
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const fontKhmer = Kantumruy_Pro({ subsets: ["khmer", "latin"], variable: "--font-khmer" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, fontKhmer.variable, "font-sans", geist.variable)}
    >
      <body>
        <ThemeProvider>
          <I18nProvider>
            <UnitProvider><TooltipProvider>{children}</TooltipProvider></UnitProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
