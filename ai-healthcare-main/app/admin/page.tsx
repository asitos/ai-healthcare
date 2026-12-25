"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminKeyBar, adminAuthHeaders, useAdminKey } from "@/components/admin-key-bar";
import { AppShell } from "@/components/app-shell";
import { readJson } from "@/lib/json";
import type { Partner } from "@/lib/types";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Inbox,
  IndianRupee,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

type TrendPoint = {
  date: string;
  label: string;
  engagement: number;
  enquiries: number;
};

type AnalyticsData = {
  totals: {
    totalEnquiries: number;
    newEnquiries: number;
    totalEvents: number;
    views: number;
    compares: number;
    estimates: number;
    activePriceOverrides: number;
    facilitiesWithPricing: number;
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
  trend: {
    week: TrendPoint[];
    month: TrendPoint[];
  };
  alerts: {
    staleNewEnquiriesCount: number;
    staleNewEnquiries: Array<{
      id: string;
      hospitalId: string;
      hospitalName: string;
      city: string;
      patientName: string;
      createdAt: string;
    }>;
    hospitalsMissingPricingCount: number;
    hospitalsMissingPricing: Array<{
      hospitalId: string;
      hospitalName: string;
      city: string;
      isVerified: boolean;
    }>;
  };
};

const partnerTypeLabels: Record<Partner["type"], string> = {
  lab: "Diagnostic lab",
  pharmacy: "Pharmacy",
  service: "Service provider",
};

export default function AdminHome() {
  const { adminKey, orgSession, ready, saveAdminKey, clearAdminKey } = useAdminKey();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [trendRange, setTrendRange] = useState<"week" | "month">("week");
  const [approvingId, setApprovingId] = useState("");
  const [reviewingId, setReviewingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async (key: string) => {
    setLoading(true);
    setError("");
    const headers = adminAuthHeaders(key, false);
    try {
      const [analyticsData, partnersData] = await Promise.all([
        readJson<AnalyticsData>(
          await fetch("/api/admin/analytics", { headers }),
          "Analytics could not be loaded.",
        ),
        readJson<{ partners: Partner[] }>(
          await fetch("/api/admin/partners", { headers }),
          "Partners could not be loaded.",
        ),
      ]);
      setAnalytics(analyticsData);
      setPartners(partnersData.partners);
    } catch (requestError) {
      setAnalytics(null);
      setPartners([]);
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
    if (!ready) return;
    void loadDashboard(adminKey);
  }, [ready, adminKey, orgSession, loadDashboard]);

  async function approvePartner(partner: Partner) {
    setApprovingId(partner.id);
    setError("");
    setNotice("");
    try {
      const result = await readJson<{ partner: Partner }>(
        await fetch("/api/admin/partners", {
          method: "PATCH",
          headers: adminAuthHeaders(adminKey),
          body: JSON.stringify({ id: partner.id, isVerified: true }),
        }),
        "Partner could not be approved.",
      );
      setPartners((current) =>
        current.map((item) => (item.id === partner.id ? result.partner : item)),
      );
      setAnalytics((current) =>
        current
          ? {
              ...current,
              totals: {
                ...current.totals,
                verifiedPartners: current.totals.verifiedPartners + 1,
              },
            }
          : current,
      );
      setReviewingId((current) => (current === partner.id ? "" : current));
      setNotice(`Approved "${result.partner.name}" as a verified partner.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Partner could not be approved.",
      );
    } finally {
      setApprovingId("");
    }
  }

  const kpis = [
    {
      icon: Inbox,
      label: "Total enquiries",
      value: analytics ? analytics.totals.totalEnquiries : "--",
      detail: analytics
        ? `${analytics.totals.newEnquiries} pending follow-up`
        : "Loading…",
    },
    {
      icon: Activity,
      label: "Cost estimates run",
      value: analytics ? analytics.totals.estimates : "--",
      detail: "Facility-specific price checks",
    },
    {
      icon: IndianRupee,
      label: "Active price overrides",
      value: analytics ? analytics.totals.activePriceOverrides : "--",
      detail: analytics
        ? `${analytics.totals.facilitiesWithPricing} facilities customized`
        : "Loading…",
    },
    {
      icon: ShieldCheck,
      label: "Verified partners",
      value: analytics ? analytics.totals.verifiedPartners : "--",
      detail: analytics
        ? `${analytics.totals.activePartners} active listings`
        : "Loading…",
    },
  ];

  const trendSeries =
    trendRange === "week"
      ? (analytics?.trend.week ?? [])
      : (analytics?.trend.month ?? []);
  const trendHasActivity = trendSeries.some(
    (point) => point.engagement > 0 || point.enquiries > 0,
  );

  const activityData = [
    { name: "Views", count: analytics?.totals.views ?? 0 },
    { name: "Compare", count: analytics?.totals.compares ?? 0 },
    { name: "Estimates", count: analytics?.totals.estimates ?? 0 },
  ];
  const activityHasData = activityData.some((item) => item.count > 0);

  const staleEnquiries = analytics?.alerts.staleNewEnquiries ?? [];
  const staleEnquiriesCount = analytics?.alerts.staleNewEnquiriesCount ?? 0;
  const missingPricingHospitals = analytics?.alerts.hospitalsMissingPricing ?? [];
  const missingPricingCount = analytics?.alerts.hospitalsMissingPricingCount ?? 0;
  const pendingPartners = partners.filter((partner) => !partner.isVerified);

  return (
    <AppShell
      mode="admin"
      title="Operations overview"
      subtitle="Enquiries, engagement activity, pricing overrides, and partner approvals."
    >
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[10px] text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl bg-mint px-3 py-2 text-[10px] text-forest"
        >
          <CheckCircle2 size={14} /> {notice}
        </p>
      )}
      <AdminKeyBar
        inputId="admin-home-key"
        adminKey={adminKey}
        orgSession={orgSession}
        onSave={saveAdminKey}
        onClear={clearAdminKey}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <>
          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[14px] font-semibold text-ink">
                    Engagement & enquiry trend
                  </h2>
                  <p className="mt-1 text-[10px] text-muted">
                    Daily facility interactions and callback enquiries over time
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(["week", "month"] as const).map((windowKey) => (
                    <button
                      key={windowKey}
                      type="button"
                      onClick={() => setTrendRange(windowKey)}
                      className={
                        trendRange === windowKey
                          ? "rounded-full bg-forest px-3 py-1 text-[10px] font-semibold text-white"
                          : "rounded-full border border-line bg-canvas px-3 py-1 text-[10px] font-semibold text-stone transition hover:border-forest"
                      }
                    >
                      {windowKey === "week" ? "Week" : "Month"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 h-[210px] w-full">
                {trendSeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={trendSeries}
                      margin={{ top: 8, right: 12, bottom: 4, left: -12 }}
                    >
                      <defs>
                        <linearGradient id="engagementFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-forest)" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="var(--color-forest)" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="enquiriesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-gold)" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="var(--color-gold)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--color-hairline)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        minTickGap={trendRange === "month" ? 20 : 8}
                        tick={{ fontSize: 10, fill: "var(--color-stone)" }}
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
                      <Area
                        type="monotone"
                        dataKey="engagement"
                        name="Engagement"
                        stroke="var(--color-forest)"
                        strokeWidth={2}
                        fill="url(#engagementFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="enquiries"
                        name="Enquiries"
                        stroke="var(--color-gold)"
                        strokeWidth={2}
                        fill="url(#enquiriesFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-[11px] text-muted">
                    Enter the administrator key to view engagement trends.
                  </div>
                )}
              </div>
              {analytics && !trendHasActivity && (
                <p className="mt-3 border-t border-line pt-3 text-[10px] text-muted">
                  No engagement or enquiry events recorded in this {trendRange} yet.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <h2 className="text-[14px] font-semibold text-ink">
                Activity flow
              </h2>
              <p className="mt-1 text-[10px] text-muted">
                Comparing discovery views, side-by-side compares, and cost estimates
              </p>
              <div className="mt-4 h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={activityData}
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
                    <Bar dataKey="count" name="Events" fill="var(--color-forest)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {analytics && analytics.enquiriesByStatus.length > 0 ? (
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
              ) : (
                analytics &&
                !activityHasData && (
                  <p className="mt-3 border-t border-line pt-3 text-[10px] text-muted">
                    No facility events logged yet. Discovery views, comparisons, and estimates populate this chart.
                  </p>
                )
              )}
            </section>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fffdf7] text-[#9b7a3d]">
                    <AlertTriangle size={15} />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-semibold text-ink">
                      Critical alerts
                    </h2>
                    <p className="text-[10px] text-muted">
                      New enquiries older than 24h & facilities awaiting pricing updates
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/enquiries"
                  className="inline-flex items-center gap-1 rounded-full border border-stone px-3 py-1 text-[10px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
                >
                  Open enquiries <ArrowRight size={12} />
                </Link>
              </div>

              {!analytics ? (
                <p className="mt-4 text-[11px] text-muted">
                  Enter the administrator key to inspect enquiry and pricing alerts.
                </p>
              ) : staleEnquiries.length > 0 ? (
                <div className="mt-3 space-y-2.5">
                  <p className="text-[10px] font-semibold text-stone">
                    {staleEnquiriesCount} New {staleEnquiriesCount === 1 ? "enquiry" : "enquiries"} waiting &gt;24h
                  </p>
                  {staleEnquiries.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e7e4d7] bg-[#fffdf7] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-[11px] font-semibold text-ink">
                          {item.patientName} · {item.hospitalName}
                        </p>
                        <p className="text-[10px] text-muted">
                          {item.city} · Received {item.createdAt}
                        </p>
                      </div>
                      <Link
                        href="/admin/enquiries"
                        className="rounded-full bg-forest px-3 py-1 text-[10px] font-semibold text-white hover:bg-[#185c47]"
                      >
                        Respond
                      </Link>
                    </div>
                  ))}
                </div>
              ) : missingPricingHospitals.length > 0 ? (
                <div className="mt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] text-stone">
                      0 New enquiries &gt;24h ·{" "}
                      <span className="font-semibold text-ink">
                        {missingPricingCount} facilities missing custom pricing updates
                      </span>
                    </p>
                    <Link
                      href="/admin/pricing"
                      className="text-[10px] font-semibold text-forest underline-offset-2 hover:underline"
                    >
                      Update pricing →
                    </Link>
                  </div>
                  {missingPricingHospitals.map((facility) => (
                    <div
                      key={facility.hospitalId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-[11px] font-semibold text-ink">
                          {facility.hospitalName}
                        </p>
                        <p className="text-[10px] text-muted">{facility.city}</p>
                      </div>
                      <Link
                        href="/admin/pricing"
                        className="rounded-full border border-line bg-white px-3 py-1 text-[10px] font-semibold text-stone transition hover:border-forest"
                      >
                        Set override
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-[11px] text-muted">
                  All clear: no New enquiries older than 24h and all facilities have pricing overrides.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint text-forest">
                    <ShieldCheck size={15} />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-semibold text-ink">
                      Pending partner approvals
                    </h2>
                    <p className="text-[10px] text-muted">
                      Unverified diagnostic labs, pharmacies, and service providers
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-canvas px-2.5 py-1 text-[10px] font-semibold text-stone">
                    {pendingPartners.length} pending
                  </span>
                  <Link
                    href="/admin/partners"
                    className="inline-flex items-center gap-1 rounded-full border border-stone px-3 py-1 text-[10px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
                  >
                    All partners <ArrowRight size={12} />
                  </Link>
                </div>
              </div>

              {!analytics ? (
                <p className="mt-4 text-[11px] text-muted">
                  Enter the administrator key to review partner submissions.
                </p>
              ) : pendingPartners.length === 0 ? (
                <p className="mt-4 text-[11px] text-muted">
                  No unverified partners pending review.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {pendingPartners.map((partner) => {
                    const isReviewing = reviewingId === partner.id;
                    const isBusy = approvingId === partner.id;
                    return (
                      <div
                        key={partner.id}
                        className="rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[11px] font-semibold text-ink">
                                {partner.name}
                              </p>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold text-stone">
                                {partnerTypeLabels[partner.type]}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-muted">
                              {partner.city} · {partner.priceTier}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void approvePartner(partner)}
                              className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-[10px] font-semibold text-white transition hover:bg-[#185c47] disabled:opacity-50"
                            >
                              {isBusy ? (
                                <LoaderCircle size={11} className="animate-spin" />
                              ) : (
                                <ShieldCheck size={11} />
                              )}
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewingId((current) =>
                                  current === partner.id ? "" : partner.id,
                                )
                              }
                              className="rounded-full border border-stone px-3 py-1 text-[10px] font-semibold text-stone transition hover:bg-stone hover:text-on-stone"
                            >
                              {isReviewing ? "Hide" : "Review"}
                            </button>
                          </div>
                        </div>
                        {isReviewing && (
                          <div className="mt-2.5 border-t border-line pt-2 text-[10px] text-stone">
                            <p>{partner.address}</p>
                            {partner.phone && <p className="mt-0.5">Phone: {partner.phone}</p>}
                            {partner.services.length > 0 && (
                              <p className="mt-0.5">
                                Services: {partner.services.join(", ")}
                              </p>
                            )}
                            {partner.notes && (
                              <p className="mt-0.5 text-muted">{partner.notes}</p>
                            )}
                            <Link
                              href="/admin/partners"
                              className="mt-1.5 inline-flex items-center gap-1 font-semibold text-forest hover:underline"
                            >
                              Edit full record in Partners <ArrowRight size={11} />
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-[14px] font-semibold text-ink">
                Top facilities by activity
              </h2>
              <p className="mt-1 text-[10px] text-muted">
                Activity breakdown across discovery, compare, estimate, and enquiries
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
        </>
      )}

      <div className="mt-5 rounded-2xl border border-line bg-white p-6 shadow-card">
        <p className="text-[14px] font-semibold text-ink">Manage directory records</p>
        <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
          Update facility pricing, service availability, and patient callback
          enquiries stored in SQLite.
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
