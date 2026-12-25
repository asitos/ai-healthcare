"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Eye,
  HeartHandshake,
  Inbox,
  KeyRound,
  LoaderCircle,
} from "lucide-react";

type AnalyticsData = {
  totals: {
    totalEnquiries: number;
    newEnquiries: number;
    totalEvents: number;
    views: number;
    compares: number;
    estimates: number;
    activePartners: number;
    verifiedPartners: number;
  };
  enquiriesByStatus: Array<{ status: string; count: number }>;
  enquiriesByHospital: Array<{
    hospitalId: string;
    hospitalName: string;
    city: string;
    count: number;
  }>;
  eventsByType: Array<{ eventType: string; count: number }>;
  eventsByHospital: Array<{
    hospitalId: string;
    hospitalName: string;
    city: string;
    views: number;
    compares: number;
    estimates: number;
    totalEvents: number;
    enquiries: number;
  }>;
};

export default function AdminHome() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [adminKey, setAdminKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (key: string) => {
    setLoading(true);
    setError("");
    try {
      const data = await readJson<AnalyticsData>(
        await fetch("/api/admin/analytics", {
          headers: key ? { Authorization: `Bearer ${key}` } : undefined,
        }),
        "Analytics could not be loaded.",
      );
      setAnalytics(data);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Analytics could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedKey =
      window.sessionStorage.getItem("aarogyapath-admin-key") ?? "";
    setAdminKey(storedKey);
    void loadAnalytics(storedKey);
  }, [loadAnalytics]);

  function updateAdminKey(value: string) {
    setAdminKey(value);
    if (value) window.sessionStorage.setItem("aarogyapath-admin-key", value);
    else window.sessionStorage.removeItem("aarogyapath-admin-key");
  }

  const kpis = [
    {
      icon: Inbox,
      label: "Total enquiries",
      value: analytics ? analytics.totals.totalEnquiries : "—",
      detail: analytics
        ? `${analytics.totals.newEnquiries} pending follow-up`
        : "Loading…",
    },
    {
      icon: Eye,
      label: "Facility views",
      value: analytics ? analytics.totals.views : "—",
      detail: "Card interactions from discovery",
    },
    {
      icon: BarChart3,
      label: "Compare impressions",
      value: analytics ? analytics.totals.compares : "—",
      detail: "Side-by-side matrix matches",
    },
    {
      icon: Activity,
      label: "Estimate calculations",
      value: analytics ? analytics.totals.estimates : "—",
      detail: "Facility-specific price checks",
    },
    {
      icon: HeartHandshake,
      label: "Active partners",
      value: analytics ? analytics.totals.activePartners : "—",
      detail: analytics
        ? `${analytics.totals.verifiedPartners} verified listings`
        : "Loading…",
    },
  ];

  const chartData = [
    { name: "Views", count: analytics?.totals.views ?? 0 },
    { name: "Compares", count: analytics?.totals.compares ?? 0 },
    { name: "Estimates", count: analytics?.totals.estimates ?? 0 },
    { name: "Enquiries", count: analytics?.totals.totalEnquiries ?? 0 },
  ];

  return (
    <AppShell
      mode="admin"
      title="A clearer view of your care services."
      subtitle="Live patient enquiry counts, engagement events, and facility pricing tools."
    >
      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e4d7] bg-[#fffdf7] p-4">
          <div className="flex items-center gap-2 text-[11px] text-red-700">
            <KeyRound size={15} /> {error}
          </div>
          <input
            type="password"
            value={adminKey}
            onChange={(event) => updateAdminKey(event.target.value)}
            placeholder="Enter ADMIN_API_KEY"
            className="rounded-lg border border-line bg-white px-3 py-1.5 text-[11px] text-ink outline-none focus:border-forest"
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map(({ icon: Icon, label, value, detail }) => (
          <div
            key={label}
            className="rounded-2xl border border-line bg-white p-5 shadow-card"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest">
              <Icon size={18} />
            </span>
            <p className="mt-4 text-[11px] font-medium text-muted">{label}</p>
            <p className="mt-1 font-display text-[28px] font-light text-ink">
              {loading ? "…" : value}
            </p>
            <p className="mt-1 text-[10px] text-stone">{detail}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="mt-5 flex items-center gap-2 py-8 text-[12px] text-muted">
          <LoaderCircle size={15} className="animate-spin" /> Aggregating live activity…
        </div>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.25fr]">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <h2 className="text-[14px] font-semibold text-ink">
              Patient engagement funnel
            </h2>
            <p className="mt-1 text-[10px] text-muted">
              Aggregated from stored facility events and callback enquiries
            </p>
            <div className="mt-4 h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, bottom: 4, left: -12 }}
                >
                  <CartesianGrid stroke="var(--color-hairline)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "var(--color-stone)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "var(--color-ash)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#4a4741",
                      backgroundColor: "#19191c",
                      color: "#ffffff",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="var(--color-forest)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {analytics && analytics.enquiriesByStatus.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
                {analytics.enquiriesByStatus.map((row) => (
                  <span
                    key={row.status}
                    className="rounded-full bg-canvas px-3 py-1 text-[10px] font-semibold text-stone"
                  >
                    {row.status}: {row.count}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-[14px] font-semibold text-ink">
                Top facilities by activity
              </h2>
              <p className="mt-1 text-[10px] text-muted">
                Real-time breakdown across discovery, compare, estimate, and enquiries
              </p>
            </div>
            {analytics && analytics.eventsByHospital.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="bg-canvas text-[9px] uppercase tracking-wider text-muted">
                      <th className="px-4 py-2.5 font-semibold">Facility</th>
                      <th className="px-3 py-2.5 font-semibold">Views</th>
                      <th className="px-3 py-2.5 font-semibold">Compares</th>
                      <th className="px-3 py-2.5 font-semibold">Estimates</th>
                      <th className="px-3 py-2.5 font-semibold">Enquiries</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.eventsByHospital.map((row) => (
                      <tr key={row.hospitalId} className="border-t border-line">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">{row.hospitalName}</p>
                          <p className="text-[9px] text-ash">{row.city}</p>
                        </td>
                        <td className="px-3 py-3 text-stone">{row.views}</td>
                        <td className="px-3 py-3 text-stone">{row.compares}</td>
                        <td className="px-3 py-3 text-stone">{row.estimates}</td>
                        <td className="px-3 py-3 font-semibold text-forest">
                          {row.enquiries}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-[11px] text-muted">
                No patient activity recorded yet. Browse Discovery, Compare, or Estimator to see live counts here.
              </div>
            )}
          </section>
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-line bg-white p-6 shadow-card">
        <p className="text-[14px] font-semibold text-ink">Keep your information useful</p>
        <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
          Review indicative pricing, service availability, and patient callback
          enquiries stored in the local SQLite database.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/admin/pricing"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[12px] font-semibold text-on-primary transition hover:opacity-90"
          >
            Manage indicative pricing <ArrowRight size={15} />
          </Link>
          <Link
            href="/admin/enquiries"
            className="inline-flex items-center gap-2 rounded-full border border-stone px-5 py-2.5 text-[12px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
          >
            View enquiries inbox <ArrowRight size={15} />
          </Link>
          <Link
            href="/admin/partners"
            className="inline-flex items-center gap-2 rounded-full border border-stone px-5 py-2.5 text-[12px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
          >
            Manage partners <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
