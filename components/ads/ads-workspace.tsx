"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { Button } from "@/components/ui/button";
import { adsService, type AdsDashboard } from "@/services/ads";
import "@/styles/seller-commerce.css";

export default function AdsWorkspace() {
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const [dashboard, setDashboard] = useState<AdsDashboard | null>(null);
  const [pixelId, setPixelId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = async () => {
    if (!shopId) return;
    const value = await adsService.dashboard(shopId);
    setDashboard(value);
    setPixelId(value.tracking.metaPixelId ?? "");
  };
  useEffect(() => {
    if (!shopId) return;
    let active = true;
    void adsService
      .dashboard(shopId)
      .then((value) => {
        if (!active) return;
        setDashboard(value);
        setPixelId(value.tracking.metaPixelId ?? "");
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Could not load ads data.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!shopId || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adsService.saveTracking(shopId, pixelId.trim() || null);
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save tracking.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function testEvent() {
    if (!shopId || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await adsService.testEvent(shopId);
      setNotice(
        `Test event sent: ${result.eventId}. ${result.testEventCodeConfigured ? "Check Meta Test Events." : "Set META_CAPI_TEST_EVENT_CODE to view it in Meta Test Events."}`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not send test event.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="seller-commerce">
      <header>
        <div>
          <h1>Ads</h1>
          <p>
            Use first-party order outcomes to assess growth. Browser Pixel
            tracking is optional and never exposes customer data from this
            workspace.
          </p>
        </div>
      </header>
      {!shopId ? (
        <p>Create or select a shop before configuring ad tracking.</p>
      ) : (
        <>
          <section className="seller-commerce-empty">
            <h2>Meta Pixel and CAPI</h2>
            <p>
              Enter numeric Pixel ID from Meta Events Manager. Storefront sends
              PageView and InitiateCheckout. Server sends Purchase only after
              seller marks order delivered, then retries CAPI failures.
            </p>
            <form className="seller-commerce-filter" onSubmit={save}>
              <label>
                Pixel ID
                <input
                  inputMode="numeric"
                  pattern="[0-9]{5,25}"
                  value={pixelId}
                  onChange={(event) =>
                    setPixelId(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="123456789012345"
                />
              </label>
              <Button type="submit" loading={busy}>
                {pixelId ? "Save Pixel" : "Disable Pixel"}
              </Button>
            </form>
            <Button
              variant="secondary"
              loading={busy}
              disabled={
                !dashboard?.tracking.enabled ||
                !dashboard?.tracking.capiConfigured
              }
              onClick={() => {
                void testEvent();
              }}
            >
              Send CAPI test event
            </Button>
            {dashboard && (
              <p>
                CAPI token:{" "}
                {dashboard.tracking.capiConfigured ? "configured" : "missing"} ·
                queued: {dashboard.capi.queued ?? 0} · delivered:{" "}
                {dashboard.capi.sent ?? 0} · failed:{" "}
                {dashboard.capi.failed ?? 0}
              </p>
            )}
            {notice && <p role="status">{notice}</p>}
            {error && <p role="alert">{error}</p>}
          </section>
          <section className="seller-commerce-empty">
            <h2>Catalog feed</h2>
            <p>
              Use public XML feed in Meta Commerce Manager. It includes active
              products with current availability and price.
            </p>
            <code>
              {dashboard?.catalogFeedPath ??
                "Catalog feed is available after your shop loads."}
            </code>
          </section>
          <section className="seller-commerce-empty">
            <h2>Storefront outcomes</h2>
            <p>
              Orders placed: {dashboard?.funnel.orders ?? 0} · Delivered:{" "}
              {dashboard?.funnel.delivered ?? 0}
            </p>
            <p>
              Placed revenue: {dashboard?.funnel.placedRevenue ?? 0} · Delivered
              revenue: {dashboard?.funnel.deliveredRevenue ?? 0}
            </p>
            <small>{dashboard?.limitation}</small>
          </section>
        </>
      )}
    </main>
  );
}
