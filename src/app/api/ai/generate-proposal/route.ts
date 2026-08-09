import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const getMockProposal = (lead: any) => {
  const name = lead.full_name || "Client Representative";
  const company = lead.company || "Your Company";
  const service = lead.service_required || "Digital Services";
  const reqs = lead.requirements || "Standard requirements mapped by discovery phase.";
  const budget = lead.budget ? `$${Number(lead.budget).toLocaleString()}` : "[Enter Budget]";
  const summary = lead.ai_summary || "AI analysis pending.";

  let proposedSolution = "";
  let deliverables = "";
  let timeline = "";

  if (service.includes("CRM") || service.includes("Automation")) {
    proposedSolution = `We propose implementing a centralized CRM Hub integrated with custom automation pipelines. This solution will connect your communications channels (Email, WhatsApp, Forms) directly to a unified dashboard, enabling automated client routing, lead scoring, and alert updates.

Our custom middleware will automate:
1. Automated ingestion of client requests.
2. Direct synchronization with your internal logging database.
3. System diagnostics logs compiled and forwarded to managers.`;
    
    deliverables = `- CRM Dashboard setup and user roles configuration.
- Custom Pabbly/Make automation workflows for lead ingestion.
- PostgreSQL database syncing script.
- Automated Slack notification triggers.
- 3 hours of staff training and detailed documentation.`;
    
    timeline = `Weeks 1-2: Audit and database mapping.
Weeks 3-4: CRM setup and custom pipeline engineering.
Week 5: Core automated workflows and test cycles.
Week 6: Handover, diagnostics verification, and staff training.`;
  } else if (service.includes("Website") || service.includes("Development")) {
    proposedSolution = `We propose building a state-of-the-art Next.js web application utilizing Tailwind CSS and Supabase as the backend engine. This configuration guarantees high speed, full accessibility compliance, and serverless scalability. 

Key architectural components include:
1. Static Site Generation (SSG) for hyper-fast response rates and SEO benefits.
2. A secure client-facing quote intake and dashboard subsystem.
3. Database level constraints with Row Level Security (RLS).`;
    
    deliverables = `- Responsive multi-page web application.
- Advanced quoting form with client verification flow.
- Admin dashboard for content management.
- Complete analytics code and search console index maps.
- SSL, domain mapping, and hosting configuration.`;
    
    timeline = `Weeks 1-2: Wireframing and design mocks.
Weeks 3-5: Next.js frontend code and Tailwind styling.
Weeks 6-7: Backend database schemas and routing middleware.
Week 8: Performance tuning, SEO verification, and launch.`;
  } else if (service.includes("SEO") || service.includes("Google Ads") || service.includes("Marketing")) {
    proposedSolution = `We propose launching a structured Search Optimization and targeted advertising campaign. This approach focuses on optimizing high-intent buyer keywords, repairing site architecture errors, and driving high-converting PPC traffic from search engines.

We will focus on:
1. Technical site audits (fixing index issues, redirects, and responsive views).
2. Advanced keyword mapping targeting immediate commercial intent.
3. High-conversion landing page copy adjustments.`;
    
    deliverables = `- Complete technical SEO audit and site performance report.
- Target keywords mapping sheet.
- Restructured Google Ads manager pipelines and copy variations.
- Custom high-conversion landing page template.
- Weekly automated analytics review and rank tracking console.`;
    
    timeline = `Weeks 1-2: Performance audit and historical analytics analysis.
Week 3: Keyword mapping and search copy review.
Week 4: Technical fixes and Ads campaigns launch.
Weeks 5-8: Weekly conversion tuning and bidding optimization.`;
  } else {
    proposedSolution = `We propose developing a tailored strategy covering content, design assets, and marketing coordination. Our focus will be creating premium, highly engaging visual assets and copies designed to grow your target audience and conversion pipelines.`;
    
    deliverables = `- Comprehensive branding design assets and logos.
- Multi-channel marketing calendar.
- Storytelling articles and social media video templates.
- Monthly metrics dashboard.`;
    
    timeline = `Weeks 1-2: Discovery, mood-boards, and competitive research.
Weeks 3-4: Assets styling, typography, and copy samples.
Weeks 5-6: System review and setup of publishing pipelines.
Weeks 7-8: Campaign launch and initial review logs.`;
  }

  return `# Business Proposal: ${service} Implementation

**Prepared for**: ${company}
**Attention**: ${name}
**Prepared by**: Antigravity AI Operations Engine
**Status**: Draft
**Date**: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}

---

## 1. Executive Summary
This document outlines a professional service proposal designed for **${company}**. Based on our assessment, **${company}** is looking to implement advanced capabilities to address core operational goals. 

We have analyzed your requirements:
> "${reqs}"

Our AI Operations analysis suggests:
* *AI Assessment Summary*: ${summary}
* *Service Focus*: ${service}

---

## 2. Proposed Solution
${proposedSolution}

---

## 3. Scope of Work & Deliverables
We will execute the implementation according to the following key deliverables:

${deliverables}

---

## 4. Suggested Timeline
The project will be completed in phases according to the following schedule:

${timeline}

---

## 5. Pricing Placeholder
The estimated budget for this project is **${budget}**. 

*Note: This is a placeholder value matching the initial budget discussion. Final pricing will be calculated based on the finalized features list and service levels.*

---

## 6. Assumptions & Next Steps
1. **Source Assets**: The client will supply branding guidelines, copywriting resources, and access to internal databases.
2. **Review Cycles**: Includes up to three rounds of design modifications.
3. **Collaboration**: Weekly review logs will keep development aligned.

### Next Steps:
* Step 1: Review and edit this proposal draft.
* Step 2: Schedule a brief discovery call to map exact parameters.
* Step 3: Approve final proposal and execute project contract.

---

## 7. Sign-off
Sincerely,

**AI Operations Sales Assistant**  
Antigravity Agency Group
`;
};

export async function POST(request: NextRequest) {
  try {
    const { leadId, leadData } = await request.json();

    if (!leadId || !leadData) {
      return NextResponse.json({ error: "Missing leadId or leadData" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const isDemoMode = !apiKey || apiKey.trim() === "";

    let proposalContent = "";

    if (isDemoMode) {
      proposalContent = getMockProposal(leadData);
    } else {
      const openai = new OpenAI({ apiKey });
      const prompt = `
        Draft a highly professional, comprehensive business proposal based on the following client lead data:

        Client Name: ${leadData.full_name || "Unknown"}
        Company: ${leadData.company || "Unknown"}
        Email: ${leadData.email || "Unknown"}
        Service Required: ${leadData.service_required || "Unknown"}
        Requirements: ${leadData.requirements || "None provided"}
        Budget: ${leadData.budget ? `$${leadData.budget}` : "Unknown"}
        AI Assessment Summary: ${leadData.ai_summary || "None"}
        AI Recommended Action: ${leadData.ai_recommended_action || "None"}

        The proposal must follow this structure exactly:
        1. Professional greeting and introduction.
        2. Requirement summary reflecting understanding of their request.
        3. Detailed proposed solution covering technical and strategic approaches.
        4. Scope of work outlining what is covered.
        5. Key deliverables listed clearly.
        6. Suggested timeline divided by weeks.
        7. Pricing placeholder showing a suggested budget of ${leadData.budget ? `$${leadData.budget}` : "to be determined"}. (Do not invent exact prices, state it is a draft estimate).
        8. Assumptions and conditions (e.g. revisions, client assets).
        9. Clear next steps.
        10. Professional closing signature.

        Use professional formatting with Markdown headings, lists, and quotes. Do not include markdown backtick blocks wrapping the entire output, return the raw markdown content directly.
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a senior business development manager at a top-tier digital agency. You write elegant, persuasive, and structured proposals.",
          },
          { role: "user", content: prompt },
        ],
      });

      proposalContent = response.choices[0]?.message?.content || "";
      if (!proposalContent) {
        proposalContent = getMockProposal(leadData);
      }
    }

    return NextResponse.json({
      success: true,
      content: proposalContent,
      demoMode: isDemoMode,
      model: isDemoMode ? "Mock Template Engine" : "gpt-4o-mini",
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
