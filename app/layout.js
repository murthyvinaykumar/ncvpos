import "./globals.css";
import { Poppins } from "next/font/google";
const p = Poppins({ subsets: ["latin"], weight: ["300","400","500","600"], variable: "--font-poppins" });
export const metadata = { title: "Tyndal Coffee POS", description: "Billing, KOT, inventory and loyalty for Tyndal Coffee" };
export default function RootLayout({ children }) {
  return <html lang="en"><body className={`${p.variable} font-sans bg-mist text-navy`}>{children}</body></html>;
}
