"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Ban, KeyRound, Laptop, Lock, LogOut, MailPlus, Phone, RotateCcw, Search, ShieldCheck, ShieldOff, Trash2, Unlock, UserCheck, UserPlus, Users } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import { accountMatches, INVITE_LIMIT, TWO_FACTOR_ROLES } from "@/lib/data/admin-api";
import type { Account, AccountKind, AccountState, Role } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { ROLE_LABEL } from "@/lib/auth/demo-users";
import { RequireRole, useActor } from "@/components/app/require-role";
import { PageHeader, StatCard, KeyValue } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Button, Checkbox, Field, Input, Segmented, Skeleton, Switch } from "@/components/ui/primitives";
import { ConfirmDialog, Dialog, Drawer, Tab, TabList, Tabs } from "@/components/ui/overlays";
import { cn, errorMessage, formatDate, formatPhone, formatTime, relativeTime } from "@/lib/utils";

const STATE_TONE: Record<AccountState, "success" | "warning" | "danger" | "neutral" | "info"> = { active: "success", invited: "info", blocked: "danger", deactivated: "neutral", deleted: "neutral" };
const STATE_LABEL: Record<AccountState, string> = { active: "Active", invited: "Invited", blocked: "Blocked", deactivated: "Deactivated", deleted: "Deleted" };
const isLocked = (a: Account) => !!a.lockedUntil && Date.parse(a.lockedUntil) > Date.now();
const INVITABLE: Role[] = ["vice_principal", "registrar", "accountant", "cashier", "exam_controller", "timetable_coordinator", "teacher", "receptionist", "auditor", "hr_officer", "librarian", "principal", "super_admin"];

type Filter = "all" | "active" | "invited" | "locked" | "blocked" | "inactive" | "shared" | "restricted";
type Pending = { kind: "state"; state: AccountState; title: string; body: string; danger?: boolean; reason: boolean } | { kind: "reset" } | { kind: "unlock" } | { kind: "signout" } | { kind: "restrict"; studentId: string; studentName: string; noPortal: boolean; noPickup: boolean };

export default function Page() {
  return (
    <RequireRole roles={["registrar"]}>
      <AccountsPage />
    </RequireRole>
  );
}

function AccountsPage() {
  const actor = useActor();
  const invalidate = useInvalidate();
  const [tab, setTab] = useState<AccountKind>("staff");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const summary = useData(["accounts", "summary"], api.accounts.summary);
  const list = useData(["accounts", tab], () => api.accounts.list(tab));
  const pending = useData(["accounts", "pending-students"], api.accounts.pendingStudents, { enabled: tab === "student" });

  const rows = useMemo(() => {
    return (list.data ?? [])
      .filter((a) => accountMatches(a, q))
      .filter((a) => {
        switch (filter) {
          case "active": return a.state === "active";
          case "invited": return a.state === "invited";
          case "locked": return isLocked(a) || a.failedAttempts >= 3;
          case "blocked": return a.state === "blocked";
          case "inactive": return a.state === "deactivated" || a.state === "deleted";
          case "shared": return a.sharedPhoneWith.length > 0;
          case "restricted": return !!a.children?.some((c) => c.noPortal || c.noPickup);
          default: return a.state !== "deleted";
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [list.data, q, filter]);
  const open = (list.data ?? []).find((a) => a.id === openId) ?? null;

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "active", label: "Active" },
    { value: "invited", label: "Invited" },
    { value: "locked", label: "Locked / failed" },
    { value: "blocked", label: "Blocked" },
    { value: "inactive", label: "Deactivated" },
    ...(tab === "parent" ? ([{ value: "shared", label: "Shared number" }, { value: "restricted", label: "Restricted" }] as const) : []),
  ];

  const columns: Column<Account>[] = [
    {
      key: "name",
      header: "Account",
      width: "minmax(220px,2fr)",
      sort: (a) => a.name,
      cell: (a) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={a.name} size={32} />
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold">{a.name}</span>
            <span className="block truncate text-xs text-muted">{a.kind === "parent" ? formatPhone(a.login) : a.login}</span>
          </span>
        </span>
      ),
    },
    { key: "detail", header: tab === "staff" ? "Role" : tab === "parent" ? "Children" : "Class", width: "minmax(150px,1.3fr)", hideBelow: "md", cell: (a) => <span className="truncate text-[13px] text-muted">{tab === "staff" ? a.roles.map((r) => ROLE_LABEL[r]).join(", ") : a.detail}</span> },
    {
      key: "state",
      header: "Status",
      width: "170px",
      sort: (a) => a.state,
      cell: (a) => (
        <span className="flex flex-wrap items-center gap-1">
          <Badge tone={STATE_TONE[a.state]} dot>{STATE_LABEL[a.state]}</Badge>
          {isLocked(a) && <Badge tone="danger"><Lock /> Locked</Badge>}
          {a.sharedPhoneWith.length > 0 && <Badge tone="warning">Shared no.</Badge>}
          {a.children?.some((c) => c.noPortal) && <Badge tone="danger">Restricted</Badge>}
        </span>
      ),
    },
    ...(tab === "staff"
      ? [{ key: "2fa", header: "2FA", width: "110px", hideBelow: "lg" as const, cell: (a: Account) => (a.twoFactor === "enrolled" ? <Badge tone="success"><ShieldCheck /> On</Badge> : a.twoFactor === "required" ? <Badge tone="warning">Not set up</Badge> : <span className="text-xs text-muted">Optional</span>) }]
      : []),
    { key: "last", header: "Last sign-in", width: "130px", hideBelow: "sm", sort: (a) => a.lastLoginAt ?? "", cell: (a) => <span className="text-xs text-muted">{a.lastLoginAt ? relativeTime(a.lastLoginAt) : "Never"}</span> },
  ];

  const createStudents = async () => {
    setBusy(true);
    try {
      const n = await api.accounts.createStudentAccounts(actor);
      toast.success(`${n} student accounts created · first-login password change required`);
      invalidate("accounts", "jobs", "audit");
      setCreateOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const s = summary.data;
  return (
    <>
      <PageHeader
        title="Accounts & access"
        description="Who can sign in, how, and what they can see. Every change here is written to the audit log."
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="size-4" /> Invite staff
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Staff accounts" value={s?.staff ?? 0} loading={summary.isLoading} hint={`${s?.parents.toLocaleString() ?? 0} parents · ${s?.students.toLocaleString() ?? 0} students`} />
        <StatCard label="Invites pending" value={s?.invited ?? 0} loading={summary.isLoading} hint="haven't set a password yet" />
        <StatCard tone={s?.locked ? "brand" : "neutral"} label="Locked right now" value={s?.locked ?? 0} loading={summary.isLoading} hint="15-minute lock after 5 failed tries" />
        <StatCard label="2FA not set up" value={s?.missing2fa ?? 0} loading={summary.isLoading} hint="required for admin roles" />
      </div>

      <Tabs value={tab} onChange={(v) => (setTab(v as AccountKind), setFilter("all"), setOpenId(null))}>
        <TabList className="mb-4">
          <Tab value="staff">Staff</Tab>
          <Tab value="parent">Parents</Tab>
          <Tab value="student" count={s?.pendingStudents || undefined}>Students</Tab>
        </TabList>
      </Tabs>

      {tab === "student" && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-[13px]">
          <Users className="size-4 shrink-0 text-muted" />
          <p className="min-w-0 flex-1 text-muted">
            Students of Grade 6–10 get portal accounts. Younger students don&apos;t have one.
            {pending.data?.length ? <strong className="text-foreground"> {pending.data.length} Grade 6 students are still waiting for an account.</strong> : null}
          </p>
          {!!pending.data?.length && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <UserCheck className="size-4" /> Create {pending.data.length} accounts
            </Button>
          )}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder={tab === "parent" ? "Search name, mobile or child" : "Search name, email or class"} className="w-full sm:w-80" />
        <Segmented size="sm" value={filter} onChange={setFilter} options={filters} />
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(a) => a.id} loading={list.isLoading} onRowClick={(a) => setOpenId(a.id)} height="calc(100vh - 420px)" rowHeight={58} empty={q ? `No accounts match "${q}".` : "No accounts in this view."} />

      <AccountDrawer account={open} onClose={() => setOpenId(null)} />
      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} />
      <ConfirmDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        loading={busy}
        title={`Create ${pending.data?.length ?? 0} student accounts?`}
        body={
          <div className="space-y-2">
            <p>Each student signs in with their roll number and must change the starting password on first login.</p>
            <ul className="max-h-40 overflow-y-auto rounded-xl border border-line text-xs">
              {(pending.data ?? []).map((p) => (
                <li key={p.id} className="flex justify-between gap-2 border-b border-line px-3 py-1.5 last:border-0">
                  <span className="truncate">{p.name}</span>
                  <span className="tabular text-muted">{p.rollNo} · {p.section}</span>
                </li>
              ))}
            </ul>
          </div>
        }
        confirmLabel="Create accounts"
        onConfirm={createStudents}
      />
    </>
  );
}

function AccountDrawer({ account: a, onClose }: { account: Account | null; onClose: () => void }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneReason, setPhoneReason] = useState("");
  const [phoneOpen, setPhoneOpen] = useState(false);
  const sessions = useData(["accounts", "sessions", a?.id], () => api.accounts.sessions(a!.id), { enabled: !!a });

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      invalidate("accounts", "audit", "messages");
      setPending(null);
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const confirm = (reason: string) => {
    if (!a || !pending) return;
    if (pending.kind === "state") void run(() => api.accounts.setState(a.id, pending.state, reason, actor), `${a.name}: ${STATE_LABEL[pending.state].toLowerCase()}`);
    if (pending.kind === "reset") void run(() => api.accounts.resetPassword(a.id, actor), "Reset code sent · all devices signed out");
    if (pending.kind === "unlock") void run(() => api.accounts.unlock(a.id, actor), "Account unlocked");
    if (pending.kind === "signout") void run(() => api.accounts.signOutAll(a.id, actor), "Signed out of every device");
    if (pending.kind === "restrict") void run(() => api.accounts.setRestriction(a.id, pending.studentId, { noPortal: pending.noPortal, noPickup: pending.noPickup }, reason, actor), "Access rule saved");
  };

  const savePhone = async () => {
    if (!a) return;
    setBusy(true);
    try {
      const r = await api.accounts.changePhone(a.id, phone, phoneReason, actor);
      toast.success(`Number changed · both numbers notified${r.sharedWith ? ` · also used by ${r.sharedWith} other account${r.sharedWith > 1 ? "s" : ""}` : ""}`);
      invalidate("accounts", "audit", "messages");
      setPhoneOpen(false);
      setPhone("");
      setPhoneReason("");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const mandatory2fa = !!a?.roles.some((r) => TWO_FACTOR_ROLES.includes(r));
  const self = a?.kind === "staff" && a.personId === actor.staffId;

  return (
    <Drawer
      open={!!a}
      onClose={() => (onClose(), setPhoneOpen(false))}
      title={a?.name}
      description={a ? `${a.kind === "staff" ? a.detail : a.kind === "parent" ? "Parent account" : `Student · ${a.detail}`}${self ? " · you" : ""}` : ""}
    >
      {a && (
        <div className="space-y-6 text-[13px]">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={STATE_TONE[a.state]} dot>{STATE_LABEL[a.state]}</Badge>
            {isLocked(a) && <Badge tone="danger"><Lock /> Locked until {formatTime(a.lockedUntil!)}</Badge>}
            {a.mustChangePassword && <Badge tone="warning">Must change password at next sign-in</Badge>}
            {a.twoFactor === "enrolled" && <Badge tone="success"><ShieldCheck /> 2FA on</Badge>}
            {a.twoFactor === "required" && <Badge tone="warning">2FA required — not set up</Badge>}
          </div>

          <KeyValue
            items={[
              { label: "Sign-in", value: a.kind === "parent" ? formatPhone(a.login) : a.login },
              { label: "Mobile", value: a.phone ? formatPhone(a.phone) : "—" },
              { label: "Roles", value: a.roles.map((r) => ROLE_LABEL[r]).join(", ") },
              { label: "Last sign-in", value: a.lastLoginAt ? `${formatDate(a.lastLoginAt)} ${formatTime(a.lastLoginAt)}` : "Never" },
              { label: "Failed attempts", value: a.failedAttempts ? `${a.failedAttempts} in a row` : "None" },
              ...(a.state === "invited" ? [{ label: "Invites sent", value: `${a.invitesSent} of ${INVITE_LIMIT}` }] : []),
            ]}
          />

          {a.sharedPhoneWith.length > 0 && (
            <div className="flex gap-2 rounded-xl bg-warning/10 p-3 text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p>This mobile number also signs in to {a.sharedPhoneWith.length} other guardian account{a.sharedPhoneWith.length > 1 ? "s" : ""}. OTP sign-in asks which account to open.</p>
            </div>
          )}

          <div>
            <p className="eyebrow mb-2">Actions</p>
            <div className="flex flex-wrap gap-2">
              {a.state === "invited" && (
                <Button size="sm" variant="secondary" loading={busy} disabled={a.invitesSent >= INVITE_LIMIT} onClick={() => run(() => api.accounts.resendInvite(a.id, actor), "Invite re-sent")}>
                  <MailPlus className="size-4" /> Resend invite
                </Button>
              )}
              {(isLocked(a) || a.failedAttempts > 0) && (
                <Button size="sm" variant="secondary" onClick={() => setPending({ kind: "unlock" })}>
                  <Unlock className="size-4" /> Unlock
                </Button>
              )}
              {a.state === "active" && (
                <Button size="sm" variant="secondary" onClick={() => setPending({ kind: "reset" })}>
                  <KeyRound className="size-4" /> Reset password
                </Button>
              )}
              {a.kind === "parent" && a.state !== "deleted" && (
                <Button size="sm" variant="secondary" onClick={() => setPhoneOpen((v) => !v)}>
                  <Phone className="size-4" /> Change mobile
                </Button>
              )}
              {a.state === "active" && (
                <Button size="sm" variant="secondary" disabled={self} onClick={() => setPending({ kind: "state", state: "blocked", title: `Block ${a.name}?`, body: "They're signed out everywhere and see a neutral message at sign-in. Nothing they recorded is changed.", danger: true, reason: true })}>
                  <Ban className="size-4" /> Block
                </Button>
              )}
              {(a.state === "blocked" || a.state === "deactivated") && (
                <Button size="sm" variant="secondary" onClick={() => setPending({ kind: "state", state: "active", title: `Reactivate ${a.name}?`, body: "They can sign in again with their existing password.", reason: false })}>
                  <RotateCcw className="size-4" /> Reactivate
                </Button>
              )}
              {a.state !== "deactivated" && a.state !== "deleted" && (
                <Button size="sm" variant="ghost" disabled={self} onClick={() => setPending({ kind: "state", state: "deactivated", title: `Deactivate ${a.name}?`, body: a.kind === "staff" ? "Use this when someone leaves. Attendance they marked, marks they entered and receipts they issued keep their name." : "They can no longer sign in. Records stay intact.", danger: true, reason: true })}>
                  <ShieldOff className="size-4" /> Deactivate
                </Button>
              )}
              {a.state === "deactivated" && (
                <Button size="sm" variant="ghost" className="text-danger" onClick={() => setPending({ kind: "state", state: "deleted", title: `Delete ${a.name}'s account?`, body: "Soft delete: the sign-in is removed, but the person's records and the audit trail stay.", danger: true, reason: true })}>
                  <Trash2 className="size-4" /> Delete
                </Button>
              )}
              {a.state === "deleted" && (
                <Button size="sm" variant="secondary" onClick={() => setPending({ kind: "state", state: "deactivated", title: `Restore ${a.name}'s account?`, body: "It comes back as Deactivated. Reactivate it afterwards to allow sign-in.", reason: true })}>
                  <RotateCcw className="size-4" /> Restore
                </Button>
              )}
            </div>
            {self && <p className="mt-2 text-xs text-muted">You can&apos;t block or deactivate your own account.</p>}
          </div>

          {phoneOpen && (
            <div className="space-y-3 rounded-xl border border-line p-4">
              <Field label="New mobile number" required hint="The old number loses access. Both numbers get a message.">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0300-1234567" inputMode="tel" />
              </Field>
              <Field label="How you checked identity" required hint="e.g. CNIC seen at the front desk">
                <Input value={phoneReason} onChange={(e) => setPhoneReason(e.target.value)} placeholder="Father visited with original CNIC" />
              </Field>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setPhoneOpen(false)}>Cancel</Button>
                <Button size="sm" loading={busy} disabled={!phone.trim() || phoneReason.trim().length < 4} onClick={savePhone}>Change number</Button>
              </div>
            </div>
          )}

          {a.kind === "staff" && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line p-4">
              <div>
                <p className="font-semibold">Two-factor sign-in</p>
                <p className="text-xs text-muted">{mandatory2fa ? "Mandatory for this role." : "Ask for a code from an authenticator app at sign-in."}</p>
              </div>
              <Switch checked={a.twoFactor !== "not_required"} disabled={mandatory2fa || busy} label="Require two-factor sign-in" onChange={(v) => run(() => api.accounts.setTwoFactor(a.id, v, actor), v ? "Two-factor sign-in required" : "Two-factor sign-in removed")} />
            </div>
          )}

          {a.children && a.children.length > 0 && (
            <div>
              <p className="eyebrow mb-2">Children & access rules</p>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {a.children.map((c) => (
                  <li key={c.studentId} className="space-y-2 px-4 py-3">
                    <p className="font-semibold">{c.studentName}</p>
                    <div className="flex flex-wrap gap-4">
                      <Checkbox checked={c.noPortal} label="No portal access" onChange={(v) => setPending({ kind: "restrict", studentId: c.studentId, studentName: c.studentName, noPortal: v, noPickup: c.noPickup })} />
                      <Checkbox checked={c.noPickup} label="No pickup" onChange={(v) => setPending({ kind: "restrict", studentId: c.studentId, studentName: c.studentName, noPortal: c.noPortal, noPickup: v })} />
                    </div>
                    {c.reason && <p className="text-xs italic text-muted">“{c.reason}”</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="eyebrow">Signed-in devices</p>
              {!!sessions.data?.length && (
                <Button size="xs" variant="ghost" onClick={() => setPending({ kind: "signout" })}>
                  <LogOut className="size-3.5" /> Sign out everywhere
                </Button>
              )}
            </div>
            {sessions.isLoading ? (
              <Skeleton className="h-20" />
            ) : sessions.data?.length ? (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {sessions.data.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 px-4 py-2.5">
                    <Laptop className="size-4 shrink-0 text-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{d.device}{d.current && <span className="ml-1.5 text-xs text-success">· most recent</span>}</p>
                      <p className="truncate text-xs text-muted">{d.location} · {d.ip} · {relativeTime(d.lastSeen)}</p>
                    </div>
                    <Button size="xs" variant="ghost" onClick={() => run(() => api.accounts.signOutSession(d.id, actor), "Device signed out")} aria-label={`Sign out ${d.device}`}>
                      Sign out
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-line px-4 py-3 text-xs text-muted">Not signed in anywhere.</p>
            )}
          </div>
        </div>
      )}
      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        loading={busy}
        tone={pending?.kind === "state" && pending.danger ? "danger" : "primary"}
        requireReason={(pending?.kind === "state" && pending.reason) || (pending?.kind === "restrict" && (pending.noPortal || pending.noPickup))}
        reasonLabel={pending?.kind === "restrict" ? "Reason or court order reference" : "Reason"}
        title={
          pending?.kind === "state" ? pending.title
          : pending?.kind === "reset" ? `Reset ${a?.name}'s password?`
          : pending?.kind === "unlock" ? `Unlock ${a?.name}?`
          : pending?.kind === "signout" ? "Sign out of every device?"
          : pending?.kind === "restrict" ? `Access rules for ${pending.studentName.split(" · ")[0]}`
          : ""
        }
        body={
          pending?.kind === "state" ? pending.body
          : pending?.kind === "reset" ? "A 6-digit code goes to their registered mobile. They're signed out everywhere and must choose a new password."
          : pending?.kind === "unlock" ? "Clears the failed-attempt count so they can try again now."
          : pending?.kind === "signout" ? "Every browser and phone signed in to this account has to sign in again."
          : pending?.kind === "restrict" ? (
            <span>
              {pending.noPortal ? "This guardian won't see this child in the portal or get messages about them. " : "Portal access for this child is allowed. "}
              {pending.noPickup ? "The front desk will refuse pickup by this guardian." : "Pickup is allowed."}
            </span>
          )
          : null
        }
        confirmLabel={pending?.kind === "state" ? (pending.state === "active" ? "Reactivate" : pending.state === "deleted" ? "Delete" : pending.state === "deactivated" && a?.state === "deleted" ? "Restore" : STATE_LABEL[pending.state].replace(/ed$/, "")) : pending?.kind === "reset" ? "Send code" : pending?.kind === "signout" ? "Sign out" : pending?.kind === "unlock" ? "Unlock" : "Save"}
        onConfirm={confirm}
      />
    </Drawer>
  );
}

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [roles, setRoles] = useState<Role[]>(["teacher"]);
  const [busy, setBusy] = useState(false);
  const canSuper = actor.roles?.includes("super_admin");

  const submit = async () => {
    setBusy(true);
    try {
      await api.accounts.invite({ ...form, roles }, actor);
      toast.success(`Invite sent to ${form.email.trim()}`);
      invalidate("accounts", "audit", "messages");
      setForm({ name: "", email: "", phone: "" });
      setRoles(["teacher"]);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Invite a staff member"
      description="They get a link to set a password. Admin roles must also set up two-factor sign-in."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!form.name.trim() || !form.email.trim() || !form.phone.trim() || !roles.length} onClick={submit}>
            <MailPlus className="size-4" /> Send invite
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required className="sm:col-span-2">
          <Input value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ms. Sana Javed" />
        </Field>
        <Field label="Work email" required>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="sana@thesmartschool.edu.pk" />
        </Field>
        <Field label="Mobile" required>
          <Input inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0300-1234567" />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[13px] font-medium">Roles</p>
          <div className="flex flex-wrap gap-1.5">
            {INVITABLE.filter((r) => r !== "super_admin" || canSuper).map((r) => {
              const on = roles.includes(r);
              return (
                <button key={r} type="button" onClick={() => setRoles(on ? roles.filter((x) => x !== r) : [...roles, r])} className={cn("rounded-full border px-3 py-1 text-xs font-semibold transition", on ? "border-brand bg-brand text-white" : "border-line text-muted hover:bg-surface-2")} aria-pressed={on}>
                  {ROLE_LABEL[r]}
                </button>
              );
            })}
          </div>
          {roles.some((r) => TWO_FACTOR_ROLES.includes(r)) && <p className="mt-2 text-xs text-warning">Two-factor sign-in will be required.</p>}
        </div>
      </div>
    </Dialog>
  );
}
