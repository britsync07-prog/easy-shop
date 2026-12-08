"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { Button } from "@/components/ui/button";
import { inventoryService } from "@/services/inventory";
import { aiStudioService, type AiStudioDraft } from "@/services/ai-studio";
import type { InventoryProduct } from "@/types/inventory";
import "@/styles/seller-commerce.css";

const message = (cause: unknown, fallback: string) =>
  cause instanceof Error ? cause.message : fallback;

export default function AiStudioWorkspace() {
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [drafts, setDrafts] = useState<AiStudioDraft[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reload = async () => {
    if (!shopId) return;
    const result = await aiStudioService.list(shopId);
    setDrafts(result.drafts);
  };
  useEffect(() => {
    if (!shopId) return;
    let active = true;
    void Promise.all([
      inventoryService.list(shopId, { page: 1, limit: 100 }),
      aiStudioService.list(shopId),
    ])
      .then(([inventory, studio]) => {
        if (active) {
          setProducts(
            inventory.products.filter((product) => product.status === "active"),
          );
          setDrafts(studio.drafts);
          setError("");
        }
      })
      .catch((cause) => {
        if (active) setError(message(cause, "Could not load AI Studio."));
      });
    return () => {
      active = false;
    };
  }, [shopId]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shopId || busy) return;
    const form = new FormData(event.currentTarget);
    if (!selected.length) {
      setError("Select at least one active product.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await aiStudioService.create(shopId, {
        brief: String(form.get("brief")),
        channel: String(form.get("channel")) as AiStudioDraft["channel"],
        productIds: selected,
      });
      event.currentTarget.reset();
      setSelected([]);
      await reload();
    } catch (cause) {
      setError(message(cause, "Could not create an AI draft."));
    } finally {
      setBusy(false);
    }
  }
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  return (
    <main className="seller-commerce">
      <header>
        <div>
          <h1>AI Studio</h1>
          <p>
            Create factual, product-grounded creative drafts. Every draft stays
            under your review; nothing publishes automatically.
          </p>
        </div>
      </header>
      {!shopId ? (
        <p>Create or select a shop before using AI Studio.</p>
      ) : (
        <>
          {error && <p role="alert">{error}</p>}
          <section className="seller-commerce-empty">
            <h2>New creative draft</h2>
            <form className="seller-commerce-filter" onSubmit={submit}>
              <label>
                Channel
                <select name="channel" defaultValue="facebook">
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                  <option value="website">Website</option>
                </select>
              </label>
              <label>
                What should this communicate?
                <textarea
                  name="brief"
                  required
                  minLength={3}
                  maxLength={2000}
                  placeholder="Highlight the product’s material and everyday use. Do not mention a sale."
                />
              </label>
              <fieldset>
                <legend>Source products</legend>
                {products.length ? (
                  products.map((product) => (
                    <label key={product.id}>
                      <input
                        type="checkbox"
                        checked={selected.includes(product.id)}
                        onChange={() => toggle(product.id)}
                      />{" "}
                      {product.name}
                    </label>
                  ))
                ) : (
                  <p>Add and activate products before creating a draft.</p>
                )}
              </fieldset>
              <Button type="submit" loading={busy} disabled={!products.length}>
                Create reviewed draft
              </Button>
            </form>
          </section>
          <section className="seller-commerce-empty">
            <h2>Draft history</h2>
            {drafts.length ? (
              drafts.map((draft) => (
                <article key={draft.id}>
                  <strong>{draft.content.headline}</strong> · {draft.channel} ·{" "}
                  {new Date(draft.createdAt).toLocaleString()}
                  <p>{draft.content.body}</p>
                  <p>
                    <strong>CTA:</strong> {draft.content.cta}
                  </p>
                  <small>
                    Verify before publishing: {draft.content.safetyNote}
                  </small>
                </article>
              ))
            ) : (
              <p>No drafts yet.</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
