"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { analyticsService, type Analytics } from "@/services/analytics";
import { Button } from "@/components/ui/button";
import "@/styles/seller-commerce.css";

const compact = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const day = (offset = 0) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const startOfDay = (value: string) => `${value}T00:00:00.000Z`;
const endOfDay = (value: string) => `${value}T23:59:59.999Z`;

export default function AnalyticsWorkspace() {
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const [data, setData] = useState<Analytics | null>(null);
  const [from, setFrom] = useState(() => day(-6));
  const [to, setTo] = useState(() => day());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!shopId) return;
    if (from > to) {
      setError("Choose an end date on or after the start date.");
      return;
    }
    setBusy(true);
    try {
      setData(
        await analyticsService.get(shopId, startOfDay(from), endOfDay(to)),
      );
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load analytics.",
      );
    } finally {
      setBusy(false);
    }
  };

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["date", "placed_orders", "delivered_orders", "delivered_revenue"],
      ...data.daily.map((item) => [
        item.date,
        String(item.placed),
        String(item.delivered),
        String(item.revenue),
      ]),
    ];
    const csv = rows
      .map((row) =>
        row.map((value) => `"${value.replace(/"/g, '""')}"`).join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `analytics-${data.period.from.slice(0, 10)}-${data.period.to.slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    void analyticsService
      .get(shopId, startOfDay(day(-6)), endOfDay(day()))
      .then((value) => {
        if (active) setData(value);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load analytics.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId]);

  return (
    <main className="seller-commerce">
      <header>
        <div>
          <h1>Analytics</h1>
          <p>
            Authoritative operational metrics. Placed revenue and delivered
            revenue remain separate.
          </p>
        </div>
        <div>
          <Button
            variant="secondary"
            onClick={() => void load()}
            disabled={!shopId}
            loading={busy}
          >
            Refresh
          </Button>
          <Button
            variant="secondary"
            onClick={exportCsv}
            disabled={!data || busy}
          >
            Export CSV
          </Button>
        </div>
      </header>
      {!shopId ? (
        <p>Create or select a shop to view analytics.</p>
      ) : (
        <>
          <form
            className="seller-commerce-filter"
            onSubmit={(event) => {
              event.preventDefault();
              void load();
            }}
          >
            <label>
              From
              <input
                type="date"
                required
                value={from}
                max={to}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label>
              To
              <input
                type="date"
                required
                value={to}
                min={from}
                max={day()}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
            <Button type="submit" disabled={busy}>
              Apply range
            </Button>
          </form>
          {error && <p role="alert">{error}</p>}
          {!data && !error ? (
            <p role="status">Loading analytics…</p>
          ) : (
            data && (
              <>
                <section className="seller-commerce-empty">
                  <h2>Sales</h2>
                  <p>
                    Placed: {compact.format(data.sales.placedOrders)} ·
                    Delivered: {compact.format(data.sales.deliveredOrders)} ·
                    Placed revenue: {compact.format(data.sales.placedRevenue)} ·
                    Delivered revenue:{" "}
                    {compact.format(data.sales.deliveredRevenue)} · RTO:{" "}
                    {compact.format(data.sales.rtoRate)}%
                  </p>
                </section>
                <section className="seller-commerce-empty">
                  <h2>Operations</h2>
                  <p>
                    Available units:{" "}
                    {compact.format(data.operations.availableUnits)} · Shipment
                    fees: {compact.format(data.operations.shipmentFees)}
                  </p>
                  <p>
                    {Object.entries(data.operations.statuses)
                      .map(([status, count]) => `${status}: ${count}`)
                      .join(" · ")}
                  </p>
                </section>
                <section className="seller-commerce-empty">
                  <h2>Customer and AI activity</h2>
                  <p>
                    New customers: {data.customers.newCustomers} ·
                    Conversations: {data.customers.conversations} · Reviewed AI
                    replies sent: {data.customers.aiRepliesSent}
                  </p>
                </section>
                <section className="seller-commerce-empty">
                  <h2>Daily sales</h2>
                  {data.daily.length ? (
                    data.daily.map((item) => (
                      <p key={item.date}>
                        <strong>{item.date}</strong> · Placed {item.placed} ·
                        Delivered {item.delivered} · Delivered revenue{" "}
                        {compact.format(item.revenue)}
                      </p>
                    ))
                  ) : (
                    <p>No order activity in this period.</p>
                  )}
                </section>
              </>
            )
          )}
        </>
      )}
    </main>
  );
}
