import Script from "next/script";

export const metadata = {
  title: "Pooneh Ghazvini – Product Designer",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        {children}
        <Script src="/portfolio.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
