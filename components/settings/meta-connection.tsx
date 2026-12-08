"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { metaService, type MetaConnection } from "@/services/meta";

export function MetaConnectionPanel({ shopId }: { shopId: string }) {
  const [connections, setConnections] = useState<MetaConnection[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const outcome = new URLSearchParams(window.location.search).get("meta");
      if (outcome === "connected")
        setNotice(
          "Meta connection completed. Connected Pages are listed below.",
        );
      if (outcome === "no_pages")
        setError(
          "Meta did not return an eligible Facebook Page. Choose a Page you manage, then try again.",
        );
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    let active = true;
    void metaService
      .connections(shopId)
      .then((data) => {
        if (active) setConnections(data.connections);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load Meta connections.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId]);
  async function connect() {
    setBusy(true);
    setError("");
    try {
      window.location.assign((await metaService.connect(shopId)).url);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not start Meta connection.",
      );
      setBusy(false);
    }
  }
  async function disconnect(connection: MetaConnection) {
    if (
      !window.confirm(
        `Disconnect ${connection.pageName}? Inbox syncing and comment automation for this Page stop immediately.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await metaService.disconnect(shopId, connection.id);
      setConnections(
        (current) =>
          current?.map((item) =>
            item.id === connection.id
              ? { ...item, status: "disconnected" }
              : item,
          ) ?? null,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not disconnect Meta.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="settings-panel">
      <div className="settings-panel-heading">
        <h2>Meta connections</h2>
      </div>
      <div className="settings-panel-body">
        <p>
          Connect Facebook Pages and linked Instagram business accounts for
          verified inbox messages.
        </p>
        {connections?.length ? (
          connections.map((connection) => (
            <p key={connection.id}>
              <strong>{connection.pageName}</strong>
              {connection.instagramUsername
                ? ` · @${connection.instagramUsername}`
                : ""}{" "}
              · {connection.status}{" "}
              {connection.status === "connected" && (
                <Button
                  variant="secondary"
                  loading={busy}
                  onClick={() => {
                    void disconnect(connection);
                  }}
                >
                  Disconnect
                </Button>
              )}
            </p>
          ))
        ) : (
          <p>No connected Pages.</p>
        )}
        {notice && <p role="status">{notice}</p>}
        {error && (
          <p role="alert" className="settings-error">
            {error}
          </p>
        )}
        <Button
          onClick={() => {
            void connect();
          }}
          loading={busy}
        >
          Connect Meta
        </Button>
      </div>
    </section>
  );
}
