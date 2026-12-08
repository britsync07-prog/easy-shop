"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Search, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { Modal } from "@/components/ui/overlays";
import { AILabel } from "./ai-primitives";
import { StatusBadge } from "@/components/ui/display";
import { releaseNavigation } from "@/config/navigation";
import { rememberedShop, subscribeShop } from "@/adapters/commerce";
import { apiRequest } from "@/lib/api/client";

export function CommandDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const shopId = useSyncExternalStore(
    subscribeShop,
    rememberedShop,
    () => null,
  );
  const normalized = query.trim().toLowerCase();
  const results = releaseNavigation.filter((item) =>
    [item.label, item.description, item.action].some((value) =>
      value.toLowerCase().includes(normalized),
    ),
  );
  async function ask() {
    if (!shopId || !query.trim() || asking) return;
    setAsking(true);
    setAnswer("");
    try {
      const result = await apiRequest<{
        command: { answer: string; risk: string };
      }>(`commands/${shopId}`, {
        method: "POST",
        body: { text: query, context: "command_center" },
      });
      setAnswer(
        `${result.command.answer}${result.command.risk === "approval_required" ? " Approval required." : ""}`,
      );
    } catch (cause) {
      setAnswer(
        cause instanceof Error
          ? cause.message
          : "Could not answer this question.",
      );
    } finally {
      setAsking(false);
    }
  }
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      className="command-modal"
      initialFocusRef={inputRef}
      metadata={<AILabel>Workspace assistant</AILabel>}
      footer={
        <div className="command-footer">
          <ShieldCheck size={15} />
          <span>Risky actions always need your approval.</span>
          <StatusBadge tone="primary">Suggest-only</StatusBadge>
        </div>
      }
      title="Command Center"
      description="Ask safe questions or find the right workspace."
    >
      <div className="command-input">
        <Search size={20} />
        <input
          ref={inputRef}
          aria-label="Ask or find a workspace"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setAnswer("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void ask();
            }
          }}
          placeholder="Ask about sales, orders, or stock…"
        />
      </div>
      <div className="ai-notice">
        <Sparkles size={18} />
        <div>
          <strong>Actions stay under your control</strong>
          <p>
            Ask safe, shop-scoped questions. Risky requests never run here; they
            need explicit approval in the relevant workspace.
          </p>
        </div>
      </div>
      {shopId && query.trim().length >= 2 && (
        <button
          type="button"
          className="button button-secondary"
          disabled={asking}
          onClick={() => {
            void ask();
          }}
        >
          {asking ? "Checking…" : "Ask workspace assistant"}
        </button>
      )}
      {answer && (
        <p role="status" className="ai-notice">
          {answer}
        </p>
      )}
      <div className="command-results">
        {results.length ? (
          results.map((item) => (
            <Link
              onClick={() => onOpenChange(false)}
              key={item.slug}
              href={`/${item.slug}`}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              <ArrowUpRight size={15} />
            </Link>
          ))
        ) : (
          <p className="muted">
            No matching pages. Ask a shop question or try “website”.
          </p>
        )}
      </div>
    </Modal>
  );
}
