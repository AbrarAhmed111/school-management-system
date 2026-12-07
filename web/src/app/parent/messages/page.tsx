"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import toast from "react-hot-toast";
import { api, staffName } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData, useMe } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/blocks";
import { Badge, Button, Segmented, Skeleton, Textarea } from "@/components/ui/primitives";
import { ChildPicker, useChildren } from "@/components/app/child-picker";
import { cn, formatTime, relativeTime } from "@/lib/utils";

type Msg = { from: "me" | "teacher"; text: string; at: string };

export default function ParentMessages() {
  const me = useMe();
  const { kids, child, select } = useChildren();
  const [tab, setTab] = useState<"notices" | "teacher">("notices");
  const anns = useData(["announcements"], api.announcements.list);
  const [acked, setAcked] = useState<string[]>([]);
  const [thread, setThread] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const teacher = staffName(seed().sections.find((s) => s.id === child?.sectionId)?.classTeacherId);
  const key = `smis.thread.${child?.id}`;

  useEffect(() => {
    if (!child) return;
    setAcked(JSON.parse(localStorage.getItem("smis.acks") ?? "[]"));
    setThread(JSON.parse(localStorage.getItem(key) ?? "null") ?? [{ from: "teacher", text: `Assalam-o-Alaikum. ${child.name.split(" ")[0]} did very well in today's English reading. Please keep up the reading at home.`, at: "2026-11-30T13:40:00+05:00" }]);
  }, [child, key]);
  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [thread]);

  const send = () => {
    if (!text.trim()) return;
    const next: Msg[] = [...thread, { from: "me", text: text.trim(), at: new Date().toISOString() }];
    setThread(next);
    localStorage.setItem(key, JSON.stringify(next));
    setText("");
    toast.success(`Sent to ${teacher}. Teachers reply during school hours.`);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Messages" actions={<Segmented value={tab} onChange={setTab} options={[{ value: "notices", label: "Notices" }, { value: "teacher", label: "Class teacher" }]} />} />
      {tab === "notices" ? (
        anns.isLoading ? (
          <Skeleton className="h-80" />
        ) : (
          <ul className="space-y-3">
            {anns.data!
              .filter((a) => a.status === "published")
              .map((a) => (
                <li key={a.id} className={cn("card p-5", a.priority === "emergency" && "ring-1 ring-danger/40")}>
                  <p className="mb-1 flex items-center gap-2 text-xs text-muted">
                    {a.priority === "emergency" && <Badge tone="danger">Urgent</Badge>}
                    {relativeTime(a.publishedAt)} · {a.author}
                  </p>
                  <h3 className="font-display text-lg leading-snug">{a.title}</h3>
                  <p className="mt-1 text-[13.5px] text-muted">{a.body}</p>
                  {a.requiresAck &&
                    (acked.includes(a.id) ? (
                      <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-success">
                        <CheckCircle2 className="size-4" /> You confirmed
                      </p>
                    ) : (
                      <Button
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          const n = [...acked, a.id];
                          setAcked(n);
                          localStorage.setItem("smis.acks", JSON.stringify(n));
                          toast.success("Thank you — the school has your confirmation");
                        }}
                      >
                        I agree / confirm
                      </Button>
                    ))}
                </li>
              ))}
          </ul>
        )
      ) : (
        <>
          <ChildPicker kids={kids} child={child} onSelect={select} />
          <div className="card flex h-[60vh] flex-col">
            <div className="border-b border-line px-4 py-3">
              <p className="font-semibold">{teacher}</p>
              <p className="text-xs text-muted">Class teacher · replies 8 AM – 4 PM on school days</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {thread.map((m, i) => (
                <div key={i} className={cn("flex", m.from === "me" && "justify-end")}>
                  <div className={cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-[13.5px]", m.from === "me" ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-surface-2")}>
                    <p dir="auto">{m.text}</p>
                    <p className={cn("mt-1 text-[10.5px]", m.from === "me" ? "text-white/70" : "text-muted")}>{formatTime(m.at)}</p>
                  </div>
                </div>
              ))}
              <div ref={end} />
            </div>
            <div className="flex gap-2 border-t border-line p-3">
              <Textarea dir="auto" rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())} placeholder={`Message ${teacher.split(" ").slice(0, 2).join(" ")}…`} className="min-h-10 resize-none" aria-label={`Message from ${me.name}`} />
              <Button onClick={send} disabled={!text.trim()} aria-label="Send">
                <Send className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
