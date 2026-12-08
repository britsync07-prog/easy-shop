"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { Button } from "@/components/ui/button";
import {
  deliveryService,
  type CourierAccount,
  type Shipment,
} from "@/services/delivery";
import "@/styles/seller-commerce.css";

export default function DeliveryWorkspace() {
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const [accounts, setAccounts] = useState<CourierAccount[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [provider, setProvider] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [serviceType, setServiceType] = useState("standard");
  const [mode, setMode] = useState<"manual" | "api">("manual");
  const [webhook, setWebhook] = useState<{
    provider: string;
    secret: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    if (!shopId) return;
    try {
      const [accountData, shipmentData] = await Promise.all([
        deliveryService.accounts(shopId),
        deliveryService.shipments(shopId),
      ]);
      setAccounts(accountData.accounts);
      setShipments(shipmentData.shipments);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load delivery data.",
      );
    }
  };

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    void Promise.all([
      deliveryService.accounts(shopId),
      deliveryService.shipments(shopId),
    ])
      .then(([accountData, shipmentData]) => {
        if (!active) return;
        setAccounts(accountData.accounts);
        setShipments(shipmentData.shipments);
        setError("");
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load delivery data.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId]);

  async function saveAccount(event: React.FormEvent) {
    event.preventDefault();
    if (!shopId || busy) return;
    setBusy(true);
    try {
      const result = await deliveryService.saveAccount(shopId, {
        provider,
        pickupAddress,
        serviceType,
        mode,
      });
      if (result.webhookSecret)
        setWebhook({
          provider: result.account.provider,
          secret: result.webhookSecret,
        });
      setProvider("");
      setPickupAddress("");
      await reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save courier.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function rotateWebhookSecret(account: CourierAccount) {
    if (
      !shopId ||
      busy ||
      !window.confirm(
        `Rotate the webhook secret for ${account.provider}? Existing provider callbacks will stop working immediately.`,
      )
    )
      return;
    setBusy(true);
    try {
      const result = await deliveryService.rotateWebhookSecret(
        shopId,
        account.provider,
      );
      setWebhook({ provider: account.provider, secret: result.webhookSecret });
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not rotate the courier webhook secret.",
      );
    } finally {
      setBusy(false);
    }
  }

  const webhookUrl =
    webhook && typeof window !== "undefined"
      ? `${window.location.origin}/api/delivery/webhooks/${encodeURIComponent(webhook.provider)}`
      : "";
  return (
    <main className="seller-commerce">
      <header>
        <div>
          <h1>Delivery</h1>
          <p>
            Connect couriers, create retryable bookings, and record delivery
            events.
          </p>
        </div>
      </header>
      {!shopId ? (
        <p>Create or select a shop before connecting a courier.</p>
      ) : (
        <>
          <form className="seller-commerce-filter" onSubmit={saveAccount}>
            <label>
              Courier
              <input
                required
                value={provider}
                onChange={(event) => setProvider(event.target.value)}
                placeholder="Pathao, RedX, manual courier"
              />
            </label>
            <label>
              Pickup address
              <input
                required
                minLength={8}
                value={pickupAddress}
                onChange={(event) => setPickupAddress(event.target.value)}
              />
            </label>
            <label>
              Service
              <select
                value={serviceType}
                onChange={(event) => setServiceType(event.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express</option>
              </select>
            </label>
            <label>
              Booking mode
              <select
                value={mode}
                onChange={(event) =>
                  setMode(event.target.value as "manual" | "api")
                }
              >
                <option value="manual">Manual</option>
                <option value="api">API queue</option>
              </select>
            </label>
            <Button loading={busy} type="submit">
              Connect courier
            </Button>
          </form>
          {error && <p role="alert">{error}</p>}
          {webhook && (
            <section className="seller-commerce-empty">
              <h2>Courier webhook setup</h2>
              <p>
                Save this secret now. It is shown only after connecting or
                rotating this courier.
              </p>
              <p>
                <strong>URL:</strong> {webhookUrl}
              </p>
              <p>
                <strong>Shop ID:</strong> {shopId}
              </p>
              <p>
                <strong>Secret:</strong> <code>{webhook.secret}</code>
              </p>
              <p>
                Send normalized JSON with <code>trackingId</code> and{" "}
                <code>status</code>, plus <code>x-easy-shop-shop-id</code> and{" "}
                <code>x-easy-shop-webhook-secret</code> headers.
              </p>
            </section>
          )}
          <section className="seller-commerce-empty">
            <h2>Connected couriers</h2>
            {accounts.length ? (
              accounts.map((account) => (
                <p key={account.id}>
                  <strong>{account.provider}</strong> · {account.mode} ·{" "}
                  {account.serviceType} · {account.status}{" "}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void rotateWebhookSecret(account)}
                  >
                    Rotate webhook secret
                  </button>
                </p>
              ))
            ) : (
              <p>
                Add a courier. Manual mode is ready for any partner; API mode
                keeps bookings in a retryable draft until a partner adapter is
                configured.
              </p>
            )}
          </section>
          <section className="seller-commerce-empty">
            <h2>Recent shipments</h2>
            {shipments.length ? (
              shipments.map((shipment) => (
                <article key={shipment.id}>
                  <strong>{shipment.provider}</strong> · {shipment.status} · COD{" "}
                  {shipment.codAmount}
                  <br />
                  <small>
                    Order {shipment.orderId}. Last update{" "}
                    {new Date(
                      shipment.events.at(-1)?.at ?? "",
                    ).toLocaleString()}
                    .
                  </small>
                </article>
              ))
            ) : (
              <p>
                No shipments yet. Confirm an order, then book it from the order
                workflow once a courier is connected.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
