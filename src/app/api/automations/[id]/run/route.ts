import { NextRequest, NextResponse } from "next/server";
import { getLeads } from "@/lib/supabase/leads";
import { getProposals } from "@/lib/supabase/proposals";
import { AutomationEngine } from "@/lib/automation/engine";
import { getAutomations } from "@/lib/supabase/automations";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { leadId, proposalId } = body;

    console.log(`[Manual Run] Triggering automation ID "${id}" manually...`, { leadId, proposalId });

    // 1. Get workflow details
    const workflows = await getAutomations();
    const workflow = workflows.find(w => w.id === id);
    if (!workflow) {
      return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    }

    // 2. Fetch target entity
    let targetEntity: any = null;
    if (workflow.trigger_type.startsWith("Proposal")) {
      const proposals = await getProposals();
      targetEntity = proposals.find(p => p.id === (proposalId || leadId));
    } else {
      const leads = await getLeads();
      targetEntity = leads.find(l => l.id === (leadId || proposalId));
    }

    if (!targetEntity) {
      return NextResponse.json({ error: "Target lead or proposal entity not found" }, { status: 404 });
    }

    // 3. Run Automation Engine trigger logic
    // Since manual triggers are forced, we skip standard condition filters inside the engine or let the engine execute
    const runs = await AutomationEngine.trigger(workflow.trigger_type, targetEntity);

    return NextResponse.json({
      success: true,
      message: `Manual trigger processed successfully for ${workflow.name}`,
      runs
    }, { status: 200 });

  } catch (err: any) {
    console.error("[Manual Run API] Error:", err);
    return NextResponse.json({ error: err.message || "Failed manual execution" }, { status: 500 });
  }
}
