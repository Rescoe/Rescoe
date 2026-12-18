import "@/styles/site.css";
import { ChakraProvider } from "@chakra-ui/react";
import { AuthProvider } from "../src/utils/authContext";
import AppErrorBoundary from "../src/components/modules/AppErrorBoundary";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import type { AppProps } from "next/app";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next";  // ← Speed Insights


import { isMobile } from "react-device-detect";
import theme from "@styles/theme";

const queryClient = new QueryClient();

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <ChakraProvider resetCSS theme={theme}>
        <QueryClientProvider client={queryClient}>
          <SessionProvider session={pageProps.session} refetchInterval={0}>
            <AuthProvider>
                <AppErrorBoundary>
                  {isMobile ? (
                    <div className="mobile-layout">
                      <Component {...pageProps} />
                    </div>
                  ) : (
                    <div className="desktop-layout">
                      <Component {...pageProps} />
                    </div>
                  )}
                </AppErrorBoundary>
                <Analytics />
                <SpeedInsights />
            </AuthProvider>
          </SessionProvider>
        </QueryClientProvider>
    </ChakraProvider>
  );
}
