"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { teamService, type TeamMember } from "@/services/team";

const roles = ["admin", "sales", "packer", "marketer", "accountant"];

export function TeamManagement({ shopId }: { shopId: string }) {
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("sales");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = async () => {
    try {
      const result = await teamService.list(shopId);
      setMembers(result.members);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load team.");
    }
  };

  useEffect(() => {
    let active = true;
    void teamService
      .list(shopId)
      .then((result) => {
        if (active) {
          setMembers(result.members);
          setError("");
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Could not load team.",
          );
      });
    return () => {
      active = false;
    };
  }, [shopId]);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await teamService.invite(shopId, email.trim(), role);
      setEmail("");
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not send invitation.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(member: TeamMember, status: "active" | "inactive") {
    setBusy(true);
    try {
      await teamService.update(shopId, member.id, { status });
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update team member.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="settings-panel">
      <div className="settings-panel-heading">
        <h2>Team access</h2>
      </div>
      <div className="settings-panel-body">
        <form className="settings-shortcuts" onSubmit={invite}>
          <label>
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Role
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              {roles.map((value) => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" loading={busy}>
            Invite staff
          </Button>
        </form>
        {error && (
          <p className="settings-error" role="alert">
            {error}
          </p>
        )}
        {members?.map((member) => (
          <p key={member.id}>
            <strong>{member.name}</strong> · {member.role} · {member.status} ·{" "}
            {member.lastActiveAt
              ? `active ${new Date(member.lastActiveAt).toLocaleDateString()}`
              : "not signed in yet"}{" "}
            {member.role !== "owner" && (
              <button
                type="button"
                onClick={() =>
                  void setStatus(
                    member,
                    member.status === "active" ? "inactive" : "active",
                  )
                }
              >
                {member.status === "active" ? "Deactivate" : "Activate"}
              </button>
            )}
          </p>
        ))}
      </div>
    </section>
  );
}
