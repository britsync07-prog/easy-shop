"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";

type AuditEvent = {
  id: string;
  actor: string;
  action: string;
  targetType?: string;
  createdAt: string;
};
type Session = {
  id: string;
  createdAt: string;
  expiresAt: string;
  current: boolean;
};
export function SecurityPanel({ shopId }: { shopId: string }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void Promise.all([
      apiRequest<{ events: AuditEvent[] }>(`security/${shopId}/audit`),
      apiRequest<{ sessions: Session[] }>("auth/sessions"),
    ])
      .then(([audit, auth]) => {
        if (!active) return;
        setEvents(audit.events);
        setSessions(auth.sessions);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load security details.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId, revision]);
  async function revoke(id: string) {
    try {
      await apiRequest(`auth/sessions/${id}`, { method: "DELETE" });
      setRevision((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not revoke session.",
      );
    }
  }
  return (
    <section className="settings-panel">
      <div className="settings-panel-heading">
        <h2>Security & audit</h2>
      </div>
      <div className="settings-panel-body">
        <h3>Active sessions</h3>
        {sessions.length ? (
          sessions.map((session) => (
            <p key={session.id}>
              {session.current
                ? "This device"
                : `Signed in ${new Date(session.createdAt).toLocaleDateString()}`}{" "}
              {!session.current && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    void revoke(session.id);
                  }}
                >
                  Revoke
                </Button>
              )}
            </p>
          ))
        ) : (
          <p>No active sessions.</p>
        )}
        <h3>Recent audit events</h3>
        {events.length ? (
          events.slice(0, 10).map((event) => (
            <p key={event.id}>
              {new Date(event.createdAt).toLocaleString()} · {event.actor} ·{" "}
              {event.action}
            </p>
          ))
        ) : (
          <p>No audit events yet.</p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  );
}
