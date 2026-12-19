import { longDate } from "@/lib/dates";
import { summaryPhrases } from "./format";
import type { DashboardData } from "@/lib/types";

/** Date and the one-sentence brief. Counts stay in the sentence so the work queue leads. */
export function TodayHeader({ data }: { data: DashboardData }) {
  return (
    <section aria-label="Summary" className="border-b border-line pb-5">
      <p className="mb-2 text-[13px] text-ink-3 md:mb-2.5">{longDate(data.asOf)}</p>
      <p className="max-w-[34em] text-[22px] leading-[1.32] text-ink-2 md:text-[26px]">
        {summaryPhrases(data).map((p, i) =>
          p.strong ? (
            <span key={i} className="tnum font-medium text-ink-1">
              {p.text}
            </span>
          ) : (
            p.text
          ),
        )}
      </p>
    </section>
  );
}
