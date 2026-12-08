"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { billingService, type BillingDashboard } from "@/services/billing";

export function BillingPanel({ shopId }: { shopId: string }) {
  const [data, setData] = useState<BillingDashboard | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => {
    let live = true;
    void billingService
      .dashboard(shopId)
      .then((value) => {
        if (live) setData(value);
      })
      .catch((cause) => {
        if (live)
          setError(
            cause instanceof Error ? cause.message : "Could not load billing.",
          );
      });
    return () => {
      live = false;
    };
  }, [shopId]);
  async function checkout(plan: "growth" | "scale") {
    setBusy(plan);
    setError("");
    try {
      const result = await billingService.checkout(shopId, plan);
      window.location.assign(result.url);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not open secure checkout.",
      );
      setBusy("");
    }
  }
  async function portal() {
    setBusy("portal");
    setError("");
    try {
      const result = await billingService.portal(shopId);
      window.location.assign(result.url);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not open billing portal.",
      );
      setBusy("");
    }
  }
  return (
    <section className="settings-panel">
      <div className="settings-panel-heading">
        <h2>Billing</h2>
      </div>
      <div className="settings-panel-body">
        {!data ? (
          <p>{error || "Loading billing…"}</p>
        ) : (
          <>
            <p>
              Plan: <strong>{data.subscription.plan}</strong> ·{" "}
              {data.subscription.status}
            </p>
            <p>
              Orders {data.usage.orders.used}/{data.usage.orders.limit} · AI
              drafts {data.usage.aiMessages.used}/{data.usage.aiMessages.limit}{" "}
              · Staff {data.usage.staff.used}/{data.usage.staff.limit}
            </p>
            <div className="settings-shortcuts">
              {data.plans
                .filter((plan) => plan.id !== "starter" && plan.available)
                .map((plan) => (
                  <Button
                    key={plan.id}
                    variant="secondary"
                    loading={busy === plan.id}
                    onClick={() => {
                      void checkout(plan.id as "growth" | "scale");
                    }}
                  >
                    Upgrade to {plan.name}
                  </Button>
                ))}
            </div>
            {data.subscription.plan !== "starter" && (
              <Button
                variant="secondary"
                loading={busy === "portal"}
                onClick={() => {
                  void portal();
                }}
              >
                Manage subscription
              </Button>
            )}
            <h3>Invoices</h3>
            {data.invoices.length ? (
              data.invoices.map((invoice) => (
                <p key={invoice.id}>
                  {invoice.hostedInvoiceUrl ? (
                    <a
                      href={invoice.hostedInvoiceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {invoice.currency} {invoice.amountDue} · {invoice.status}
                    </a>
                  ) : (
                    <>
                      {invoice.currency} {invoice.amountDue} · {invoice.status}
                    </>
                  )}
                </p>
              ))
            ) : (
              <p>No invoices yet.</p>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  );
}
