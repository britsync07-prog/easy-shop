"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { Button } from "@/components/ui/button";
import { paymentsService, type PaymentDashboard } from "@/services/payments";
import "@/styles/seller-commerce.css";

export default function PaymentsWorkspace() {
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const [dashboard, setDashboard] = useState<PaymentDashboard | null>(null);
  const [orderId, setOrderId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<
    "cod" | "bkash" | "nagad" | "easypaisa" | "jazzcash" | "bank" | "manual"
  >("bkash");
  const [kind, setKind] = useState<"advance_request" | "payment" | "refund">(
    "payment",
  );
  const [transactionId, setTransactionId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reload = async () => {
    if (!shopId) return;
    try {
      setDashboard(await paymentsService.dashboard(shopId));
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load payments.",
      );
    }
  };
  useEffect(() => {
    if (!shopId) return;
    let active = true;
    void paymentsService
      .dashboard(shopId)
      .then((value) => {
        if (active) setDashboard(value);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Could not load payments.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!shopId || busy) return;
    setBusy(true);
    try {
      await paymentsService.record(shopId, {
        orderId,
        amount: Number(amount),
        method,
        kind,
        ...(transactionId.trim()
          ? { transactionId: transactionId.trim() }
          : {}),
      });
      setOrderId("");
      setAmount("");
      setTransactionId("");
      await reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not record payment.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="seller-commerce">
      <header>
        <div>
          <h1>Payments</h1>
          <p>
            Record COD, advance payments, refunds, and settlement evidence with
            an immutable audit trail.
          </p>
        </div>
      </header>
      {!shopId ? (
        <p>Create or select a shop before recording payments.</p>
      ) : (
        <>
          <section className="seller-commerce-empty">
            <h2>Money overview</h2>
            <p>
              Collected: {dashboard?.summary.collected ?? 0} · Pending advance:{" "}
              {dashboard?.summary.pending ?? 0} · Refunded:{" "}
              {dashboard?.summary.refunded ?? 0}
            </p>
          </section>
          <form className="seller-commerce-filter" onSubmit={submit}>
            <label>
              Order ID
              <input
                required
                value={orderId}
                onChange={(event) => setOrderId(event.target.value)}
              />
            </label>
            <label>
              Action
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as typeof kind)}
              >
                <option value="payment">Mark payment</option>
                <option value="advance_request">Request advance</option>
                <option value="refund">Record refund</option>
              </select>
            </label>
            <label>
              Method
              <select
                value={method}
                onChange={(event) =>
                  setMethod(event.target.value as typeof method)
                }
              >
                {[
                  "cod",
                  "bkash",
                  "nagad",
                  "easypaisa",
                  "jazzcash",
                  "bank",
                  "manual",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Amount
              <input
                required
                min="0.01"
                step="0.01"
                type="number"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </label>
            <label>
              Transaction ID
              <input
                value={transactionId}
                onChange={(event) => setTransactionId(event.target.value)}
              />
            </label>
            <Button type="submit" loading={busy}>
              Save record
            </Button>
          </form>
          {error && <p role="alert">{error}</p>}
          <section className="seller-commerce-empty">
            <h2>Recent records</h2>
            {dashboard?.payments.length ? (
              dashboard.payments.map((payment) => (
                <article key={payment.id}>
                  <strong>{payment.kind}</strong> · {payment.method} ·{" "}
                  {payment.status} ·{" "}
                  {payment.paidAmount || payment.expectedAmount}
                  <br />
                  <small>
                    Order {payment.orderId}. Updated{" "}
                    {new Date(payment.updatedAt).toLocaleString()}.
                  </small>
                </article>
              ))
            ) : (
              <p>No payment records yet.</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
