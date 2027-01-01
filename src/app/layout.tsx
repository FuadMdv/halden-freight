import type { Metadata } from "next";
import { clockAttribute } from "@/company/clock";
import "./base.css";
import "./shell.css";
import "./map.css";
import "./trip.css";
import "./today.css";
import "./loads.css";
import "./drivers.css";
import "./lanes.css";
import "./costs.css";
import "./my-trip.css";
import "./hauls.css";

export const metadata: Metadata = {
  title: { default: "Halden Freight", template: "%s | Halden Freight" },
  description: "Return loads for a regional trucking company, compared by what they really earn.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" {...clockAttribute()}>
      <body>{children}</body>
    </html>
  );
}
