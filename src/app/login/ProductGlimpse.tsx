import { StatusPill } from "@/components/ui/Badge";
import { Money } from "@/components/ui/Money";
import { Panel } from "@/components/ui/Panel";
import { ProportionBar } from "@/components/ui/ProportionBar";
import { Table, Td, Th } from "@/components/ui/Table";
import { stageColor } from "@/components/ui/stage";
import { PIPELINE_STAGES, STAGE_META } from "@/lib/constants";
import type { LoginGlimpseData } from "@/lib/loginGlimpse";

/** Live pipeline and ledger rows from the demo workspace. */
export function ProductGlimpse({ data, className }: { data: LoginGlimpseData; className?: string }) {
  return (
    <Panel as="figure" title="A day in the book" meta={data.workspaceName} className={className}>
      <ProportionBar
        size="sm"
        aria-label="Pipeline by value"
        emptyLabel="Empty stage"
        segments={PIPELINE_STAGES.map((s) => ({
          key: s,
          label: STAGE_META[s].label,
          value: data.pipeline[s],
          color: stageColor(s),
          valueClassName: s === "won" ? "text-paid" : undefined,
        }))}
      />
      <Table className="mt-5">
        <thead>
          <tr>
            <Th>Invoice</Th>
            <Th>Account</Th>
            <Th numeric>Amount</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {data.invoices.map((inv) => (
            <tr key={inv.id}>
              <Td className="font-mono text-[13px]">#{inv.no}</Td>
              <Td>{inv.account}</Td>
              <Td numeric>
                <Money value={inv.amount} />
              </Td>
              <Td>
                <StatusPill status={inv.status} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Panel>
  );
}
