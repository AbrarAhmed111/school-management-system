"use client";

import { useMemo } from "react";
import { api, labelSection, TODAY } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { BarList } from "@/components/ui/charts";
import { Skeleton } from "@/components/ui/primitives";
import { DiaryBoard } from "@/components/app/diary-board";
import { pct } from "@/lib/utils";

export default function DiaryPage() {
  const all = useData(["diary", "all", ""], () => api.diary.list());
  const sections = useMemo(() => seed().sections.map((s) => s.id), []);
  const posts = useMemo(() => all.data ?? [], [all.data]);
  const todayPosts = posts.filter((p) => p.postedAt.startsWith(TODAY));
  const seen = posts.reduce((a, p) => a + p.seenCount, 0);
  const aud = posts.reduce((a, p) => a + p.audience, 0);
  const bySection = useMemo(() => {
    const m = new Map<string, number>();
    posts.forEach((p) => p.sectionIds.forEach((s) => m.set(s, (m.get(s) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [posts]);

  return (
    <>
      <PageHeader title="Diary & homework" description="What every class was asked to do, and whether parents saw it. Teachers post from their phone in under a minute." />
      <div className="mb-6 grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <StatCard label="Posts today" value={todayPosts.length} loading={all.isLoading} />
          <StatCard label="Parents who opened" value={`${pct(seen, aud, 0)}%`} loading={all.isLoading} hint="last 2 weeks" />
          <StatCard tone="ink" label="Sections posting" value={new Set(posts.flatMap((p) => p.sectionIds)).size} loading={all.isLoading} hint={`of ${sections.length}`} />
        </div>
        <Section title="Most active sections">{all.data ? <BarList items={bySection.map(([s, n]) => ({ label: labelSection(s), value: n }))} format={(n) => `${n} posts`} /> : <Skeleton className="h-40" />}</Section>
      </div>
      <DiaryBoard sections={sections} />
    </>
  );
}
