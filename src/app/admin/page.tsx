import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/admin-app";
import "./admin.css";

export const metadata: Metadata = {
  title: "Administration | Dar Al Achab",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp />;
}
