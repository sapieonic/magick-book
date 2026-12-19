"use client";
import { Page, PageSplit } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDataChanged } from "@/components/layout/ShellContext";
import { Panel } from "@/components/ui/Panel";
import { ErrorState, Skeleton } from "@/components/ui/Misc";
import { TodayHeader } from "@/components/dashboard/TodayHeader";
import { PipelineRibbon } from "@/components/dashboard/PipelineRibbon";
import { WorkQueue } from "@/components/dashboard/WorkQueue";
import { StageTable } from "@/components/dashboard/StageTable";
import { ReceivablesRail } from "@/components/dashboard/ReceivablesRail";
import { useApi } from "@/lib/client";
import type { DashboardData } from "@/lib/types";

export default function DashboardPage() {
  const { data, loading, error, refresh } = useApi<DashboardData>("/api/dashboard");
  // The queue's actions all go through `api`, so this one subscription reloads Today once per change.
  useDataChanged(refresh);

  return (
    <Page>
      <PageHeader title="Today" />
      {error ? (
        <Panel>
          <ErrorState message={error} onRetry={refresh} />
        </Panel>
      ) : loading || !data ? (
        <TodaySkeleton />
      ) : (
        <Today data={data} />
      )}
    </Page>
  );
}

function Today({ data }: { data: DashboardData }) {
  const now = new Date(data.asOf);
  return (
    <>
      <TodayHeader data={data} />
      <PageSplit railLabel="Receivables" rail={<ReceivablesRail receivables={data.receivables} upcoming={data.upcoming} now={now} />}>
        <WorkQueue items={data.queue} now={now} />
        <PipelineRibbon data={data} />
        <StageTable pipeline={data.pipeline} now={now} />
      </PageSplit>
    </>
  );
}

function TodaySkeleton() {
  return (
    <div aria-busy="true" className="contents">
      <span className="sr-only" role="status">
        Loading today
      </span>
      <div>
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-3 h-8 w-full max-w-2xl" />
        <Skeleton className="mt-2 h-8 w-2/3 max-w-xl" />
      </div>
      <PageSplit
        rail={[0, 1].map((i) => (
          <Panel key={i}>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-3 h-10 w-36" />
            <Skeleton className="mt-3 h-3 w-full" />
          </Panel>
        ))}
      >
        <Panel>
          <Skeleton className="h-4 w-28" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="mt-4 h-10 w-full" />
          ))}
        </Panel>
        <Panel>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-7 w-full" />
          <Skeleton className="mt-2 h-6 w-full" />
        </Panel>
      </PageSplit>
    </div>
  );
}
