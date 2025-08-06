// src/app/layout.tsx
import { Inter } from "next/font/google";
import { Suspense } from 'react'; // ⭐ ADDED: Import Suspense ⭐
import "../styles/globals.css";
import '../styles/profile.css';
import { AuthProvider } from "../context/AuthContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Cerena - Your AI Study Buddy",
  description: "Get instant help with your studies.",
  icons: {
    icon: '/favicon.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/* ⭐ WRAPPED WITH SUSPENSE: This handles the useSearchParams hook ⭐ */}
        <Suspense fallback={<div>Loading...</div>}>
          <AuthProvider>
            {children}
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}