"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { Button } from "@/components/ui/button";
import {
  marketingService,
  type MarketingDashboard,
} from "@/services/marketing";
import "@/styles/seller-commerce.css";

const empty = {
  coupons: [],
  segments: [],
  campaigns: [],
  commentRules: [],
  comments: [],
} as MarketingDashboard;
const failure = (cause: unknown, fallback: string) =>
  cause instanceof Error ? cause.message : fallback;

export default function MarketingWorkspace() {
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const [data, setData] = useState<MarketingDashboard>(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    if (!shopId) return;
    try {
      setData(await marketingService.dashboard(shopId));
      setError("");
    } catch (cause) {
      setError(failure(cause, "Could not load marketing data."));
    }
  };
  useEffect(() => {
    if (!shopId) return;
    let active = true;
    void marketingService
      .dashboard(shopId)
      .then((value) => {
        if (active) {
          setData(value);
          setError("");
        }
      })
      .catch((cause) => {
        if (active) setError(failure(cause, "Could not load marketing data."));
      });
    return () => {
      active = false;
    };
  }, [shopId]);
  async function run(action: () => Promise<unknown>) {
    if (!shopId || busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
    } catch (cause) {
      setError(failure(cause, "Could not save the marketing setting."));
    } finally {
      setBusy(false);
    }
  }
  if (!shopId)
    return (
      <main className="seller-commerce">
        <header>
          <div>
            <h1>Marketing</h1>
            <p>Create or select a shop before configuring promotions.</p>
          </div>
        </header>
      </main>
    );
  return (
    <main className="seller-commerce">
      <header>
        <div>
          <h1>Marketing</h1>
          <p>
            Manage coupons, consent-aware campaign drafts, and reviewable social
            comment rules.
          </p>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      <section className="seller-commerce-empty">
        <h2>Coupons</h2>
        <form
          className="seller-commerce-filter"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void run(async () => {
              await marketingService.createCoupon(shopId, {
                code: String(form.get("code")),
                type: String(form.get("type")) as "percent" | "fixed",
                value: Number(form.get("value")),
                minOrder: Number(form.get("minOrder") || 0),
              });
              event.currentTarget.reset();
            });
          }}
        >
          <label>
            Code
            <input
              name="code"
              required
              maxLength={32}
              placeholder="WELCOME10"
            />
          </label>
          <label>
            Type
            <select name="type">
              <option value="percent">Percent</option>
              <option value="fixed">Fixed amount</option>
            </select>
          </label>
          <label>
            Value
            <input name="value" type="number" min="0.01" step="0.01" required />
          </label>
          <label>
            Minimum order
            <input
              name="minOrder"
              type="number"
              min="0"
              step="0.01"
              defaultValue="0"
            />
          </label>
          <Button type="submit" loading={busy}>
            Create coupon
          </Button>
        </form>
        {data.coupons.length ? (
          data.coupons.map((coupon) => (
            <article key={coupon.id}>
              <strong>{coupon.code}</strong> ·{" "}
              {coupon.type === "percent" ? `${coupon.value}%` : coupon.value} ·{" "}
              {coupon.status} · used {coupon.used}{" "}
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void run(() =>
                    marketingService.updateCoupon(
                      shopId,
                      coupon.id,
                      coupon.status === "active" ? "inactive" : "active",
                    ),
                  )
                }
              >
                {coupon.status === "active" ? "Disable" : "Enable"}
              </Button>
            </article>
          ))
        ) : (
          <p>No coupons yet.</p>
        )}
      </section>
      <section className="seller-commerce-empty">
        <h2>Customer segments</h2>
        <form
          className="seller-commerce-filter"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void run(async () => {
              await marketingService.createSegment(shopId, {
                name: String(form.get("name")),
                filters: {
                  ...(String(form.get("source"))
                    ? { source: String(form.get("source")) }
                    : {}),
                  ...(String(form.get("inactiveDays"))
                    ? { inactiveDays: Number(form.get("inactiveDays")) }
                    : {}),
                },
              });
              event.currentTarget.reset();
            });
          }}
        >
          <label>
            Name
            <input
              name="name"
              required
              maxLength={80}
              placeholder="Past buyers"
            />
          </label>
          <label>
            Source
            <select name="source">
              <option value="">Any source</option>
              <option value="storefront">Storefront</option>
              <option value="facebook">Facebook</option>
              <option value="instagram">Instagram</option>
              <option value="manual">Manual</option>
            </select>
          </label>
          <label>
            Inactive days
            <input name="inactiveDays" type="number" min="1" />
          </label>
          <Button type="submit" loading={busy}>
            Save segment
          </Button>
        </form>
        {data.segments.length ? (
          data.segments.map((segment) => (
            <article key={segment.id}>
              <strong>{segment.name}</strong> ·{" "}
              {segment.filters.source || "all sources"}
              {segment.filters.inactiveDays
                ? ` · inactive ${segment.filters.inactiveDays} days`
                : ""}
            </article>
          ))
        ) : (
          <p>No saved segments yet.</p>
        )}
      </section>
      <section className="seller-commerce-empty">
        <h2>Campaign drafts</h2>
        <p>
          Delivery stays disabled until the relevant customer consent and
          channel transport are configured.
        </p>
        <form
          className="seller-commerce-filter"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void run(async () => {
              await marketingService.createCampaign(shopId, {
                name: String(form.get("name")),
                segmentId: String(form.get("segmentId")) || undefined,
                channel: String(form.get("channel")) as
                  "messenger" | "whatsapp" | "sms",
                text: String(form.get("text")),
              });
              event.currentTarget.reset();
            });
          }}
        >
          <label>
            Name
            <input name="name" required maxLength={100} />
          </label>
          <label>
            Audience
            <select name="segmentId">
              <option value="">All consented customers</option>
              {data.segments.map((segment) => (
                <option value={segment.id} key={segment.id}>
                  {segment.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Channel
            <select name="channel">
              <option value="messenger">Messenger</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
            </select>
          </label>
          <label>
            Message
            <textarea name="text" required maxLength={4000} />
          </label>
          <Button type="submit" loading={busy}>
            Save draft
          </Button>
        </form>
        {data.campaigns.length ? (
          data.campaigns.map((campaign) => (
            <article key={campaign.id}>
              <strong>{campaign.name}</strong> · {campaign.channel} ·{" "}
              {campaign.status}
            </article>
          ))
        ) : (
          <p>No campaign drafts yet.</p>
        )}
      </section>
      <section className="seller-commerce-empty">
        <h2>Comment rules</h2>
        <p>
          Automatic replies are a deliberate opt-in. Review public and private
          copy before enabling a rule.
        </p>
        <form
          className="seller-commerce-filter"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void run(async () => {
              await marketingService.createCommentRule(shopId, {
                keywords: String(form.get("keywords"))
                  .split(",")
                  .map((word) => word.trim())
                  .filter(Boolean),
                publicReply: String(form.get("publicReply")),
                dmTemplate: String(form.get("dmTemplate")),
                delaySeconds: Number(form.get("delaySeconds") || 0),
                limitPerHour: Number(form.get("limitPerHour") || 20),
                mode: String(form.get("mode")) as "manual" | "auto",
              });
              event.currentTarget.reset();
            });
          }}
        >
          <label>
            Keywords
            <input name="keywords" required placeholder="price, details" />
          </label>
          <label>
            Public reply
            <textarea name="publicReply" required maxLength={1000} />
          </label>
          <label>
            Private reply
            <textarea name="dmTemplate" required maxLength={4000} />
          </label>
          <label>
            Mode
            <select name="mode">
              <option value="manual">Review before send</option>
              <option value="auto">Auto-send Facebook reply</option>
            </select>
          </label>
          <label>
            Delay (seconds)
            <input
              name="delaySeconds"
              type="number"
              min="0"
              max="3600"
              defaultValue="0"
            />
          </label>
          <label>
            Hourly limit
            <input
              name="limitPerHour"
              type="number"
              min="1"
              max="100"
              defaultValue="20"
            />
          </label>
          <Button type="submit" loading={busy}>
            Save rule
          </Button>
        </form>
        {data.commentRules.length ? (
          data.commentRules.map((rule) => (
            <article key={rule.id}>
              <strong>{rule.keywords.join(", ")}</strong> · {rule.mode} ·{" "}
              {rule.limitPerHour}/hour · {rule.enabled ? "enabled" : "disabled"}
            </article>
          ))
        ) : (
          <p>No comment rules yet.</p>
        )}
        <h3>Comment moderation queue</h3>
        {data.comments.length ? (
          data.comments.slice(0, 20).map((comment) => (
            <article key={comment.id}>
              <strong>{comment.platform}</strong> · {comment.status}
              <p>{comment.text}</p>
              {comment.reply && <p>Reply: {comment.reply}</p>}
              <Button
                variant="secondary"
                onClick={() => {
                  void run(() =>
                    marketingService.convertCommentToLead(shopId, comment.id),
                  );
                }}
              >
                Convert to lead
              </Button>
            </article>
          ))
        ) : (
          <p>No captured comments yet.</p>
        )}
      </section>
    </main>
  );
}
