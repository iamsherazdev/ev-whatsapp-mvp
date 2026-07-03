import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'EV WhatsApp MVP',
  description: 'EV charging WhatsApp automation MVP'
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
