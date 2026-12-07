"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Award, Download, Printer, Trophy } from "lucide-react";
import { api, labelSection } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { gradeTone, type Letter } from "@/lib/domain/grading";
import { subjectName } from "@/lib/labels";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Button, Select, Skeleton } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { BarList, ColumnChart, SERIES } from "@/components/ui/charts";
import { ReportCard } from "@/components/app/report-card";
import { cn, downloadCSV } from "@/lib/utils";

type Tab = Awaited<ReturnType<typeof api.academics.tabulate>>;
type Row = Tab["rows"][number];
const GRADES: Letter[] = ["A+", "A", "B", "C", "D", "E", "F"];

function Results() {
  const params = useSearchParams();
  const exams = useData(["exams"], api.academics.exams);
  const [examId, setExamId] = useState(() => {
    const q = params.get("exam");
    const e = seed().exams.find((x) => x.id === q);
    return e && (e.status === "published" || e.status === "marking") ? e.id : "ex-m1";
  });
  const [sectionId, setSectionId] = useState(() => {
    const q = params.get("section");
    return q && seed().sections.some((s) => s.id === q) ? q : "g7-b";
  });
  const tab = useData(["tabulate", examId, sectionId], () => api.academics.tabulate(examId, sectionId));
  const [card, setCard] = useState<Row | null>(null);
  const exam = exams.data?.find((e) => e.id === examId);
  const rows = useMemo(() => tab.data?.rows ?? [], [tab.data]);
  const valid = rows.filter((r) => r.percent != null);
  const avg = valid.length ? valid.reduce((a, r) => a + r.percent!, 0) / valid.length : 0;

  const dist = GRADES.map((g) => ({ label: g, values: [rows.filter((r) => r.grade === g).length] }));
  const subjAvg = useMemo(
    () =>
      (tab.data?.subjects ?? []).map((s) => {
        const vals = rows.map((r) => r.per.find((p) => p.subject === s)).filter((p) => p && typeof p.value === "number") as { value: number; max: number }[];
        return { label: subjectName(s), value: vals.length ? Math.round((vals.reduce((a, p) => a + p.value / p.max, 0) / vals.length) * 100) : 0 };
      }),
    [tab.data, rows],
  );

  const columns: Column<Row>[] = [
    { key: "pos", header: "#", width: "56px", sort: (r) => r.position ?? 999, cell: (r) => <span className={cn("font-display text-base tabular", r.position && r.position <= 3 && "text-marigold-600")}>{r.position ?? "—"}</span> },
    {
      key: "s",
      header: "Student",
      width: "minmax(200px,2fr)",
      sort: (r) => r.student.rollNo,
      cell: (r) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <Avatar name={r.student.name} src={r.student.photo} size={30} />
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold">{r.student.name}</span>
            <span className="text-xs text-muted">Roll {r.student.rollNo}</span>
          </span>
        </span>
      ),
    },
    ...(tab.data?.subjects ?? []).map(
      (s): Column<Row> => ({
        key: s,
        header: s,
        width: "56px",
        align: "right",
        hideBelow: "lg",
        cell: (r) => {
          const p = r.per.find((x) => x.subject === s)!;
          return <span className={cn("tabular text-[12.5px]", typeof p.value === "number" && (p.value / p.max) * 100 < 33 && "font-semibold text-danger")}>{p.value ?? "—"}</span>;
        },
      }),
    ),
    { key: "t", header: "Total", width: "84px", align: "right", sort: (r) => r.total, cell: (r) => <span className="font-semibold tabular">{r.total}</span> },
    { key: "p", header: "%", width: "70px", align: "right", sort: (r) => r.percent ?? -1, cell: (r) => <span className="tabular">{r.percent ?? "—"}</span> },
    { key: "g", header: "Grade", width: "70px", align: "center", cell: (r) => <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", gradeTone[r.grade as Letter] ?? "")}>{r.grade}</span> },
    { key: "o", header: "Outcome", width: "130px", hideBelow: "md", cell: (r) => (r.fails ? <Badge tone={r.fails > 2 ? "danger" : "warning"}>{r.fails} below pass</Badge> : <Badge tone="success">Pass</Badge>) },
  ];

  return (
    <>
      <PageHeader
        title="Results & report cards"
        description="Tabulation with competition ranking (1, 2, 2, 4). Blanks block results; absence counts as zero for the subject only."
        actions={
          <>
            <Select value={examId} onChange={(e) => setExamId(e.target.value)} className="w-56">
              {exams.data
                ?.filter((e) => e.status === "published" || e.status === "marking")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </Select>
            <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-28">
              {seed().sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {labelSection(s.id)}
                </option>
              ))}
            </Select>
          </>
        }
      />
      {tab.data && tab.data.states.some((s) => s !== "locked" && s !== "published") && (
        <div className="mb-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-[13px] text-warning">
          {tab.data.states.filter((s) => s !== "locked" && s !== "published").length} award sheets in this section are not locked yet — this is a provisional result.{" "}
          <Link href={`/admin/exams/marks?exam=${examId}`} className="font-semibold underline">
            Open award sheets
          </Link>
        </div>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Class average" value={`${avg.toFixed(1)}%`} loading={tab.isLoading} />
        <StatCard label="Pass rate" value={`${rows.length ? Math.round((rows.filter((r) => !r.fails).length / rows.length) * 100) : 0}%`} loading={tab.isLoading} hint="no subject below 33%" />
        <StatCard tone="brand" label="Top of the section" value={rows.find((r) => r.position === 1)?.student.name.split(" ").slice(0, 2).join(" ") ?? "—"} loading={tab.isLoading} icon={<Trophy />} hint={`${rows.find((r) => r.position === 1)?.percent ?? ""}%`} />
        <StatCard label="Need support" value={rows.filter((r) => r.fails > 1).length} loading={tab.isLoading} hint="2+ subjects below pass" />
      </div>
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Section title="Grade distribution">{tab.data ? <ColumnChart height={190} data={dist} series={[{ label: "Students", color: SERIES[1] }]} format={(n) => `${n}`} /> : <Skeleton className="h-48" />}</Section>
        <Section title="Average by subject">{tab.data ? <BarList items={subjAvg.sort((a, b) => b.value - a.value)} format={(n) => `${n}%`} /> : <Skeleton className="h-48" />}</Section>
      </div>
      <div className="mb-3 flex items-center gap-2">
        <p className="text-sm font-semibold">{exam?.name}</p>
        <Button size="sm" variant="secondary" className="ml-auto" onClick={() => downloadCSV(`result-${sectionId}-${examId}.csv`, [["Pos", "Roll", "Name", ...(tab.data?.subjects ?? []), "Total", "%", "Grade"], ...rows.map((r) => [r.position ?? "", r.student.rollNo, r.student.name, ...r.per.map((p) => p.value ?? ""), r.total, r.percent ?? "", r.grade])])}>
          <Download className="size-4" /> Gazette CSV
        </Button>
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(r) => r.student.id} loading={tab.isLoading} onRowClick={setCard} height={560} rowHeight={52} />

      <Dialog
        open={!!card}
        onClose={() => setCard(null)}
        size="xl"
        title="Report card"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCard(null)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
          </>
        }
      >
        {card && (
          <div className="print-area">
            <ReportCard data={{ ...card, examName: exam?.name ?? "", classSize: rows.length, attendance: 92 }} />
          </div>
        )}
      </Dialog>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <Award className="size-3.5" /> Click any student to open and print their report card.
      </p>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Results />
    </Suspense>
  );
}
