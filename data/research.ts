import type { ResearchAgent, ResearchMode, ResearchReport, ResearchSource } from "@/types/research";

export const modes: Record<ResearchMode, { label: string; description: string; duration: number }> = {
  quick: { label: "Quick", description: "A focused overview of the topic.", duration: 6300 },
  deep: { label: "Deep", description: "A broader look with multiple perspectives.", duration: 10500 },
  expert: { label: "Expert", description: "A deeper investigation with more rounds of evidence review.", duration: 15750 },
};

export const examples = [
  { label: "AI agents", question: "How are autonomous AI agents transforming software engineering?" },
  { label: "Blockchain scalability", question: "Compare Solana and Ethereum scalability architectures." },
  { label: "Model Context Protocol", question: "How does the Model Context Protocol work?" },
  { label: "Limits of RAG", question: "What are the limitations of retrieval-augmented generation?" },
];

export const agents: ResearchAgent[] = [
  { id: "planner", name: "Planner", responsibility: "Breaks the question into research objectives and defines scope." },
  { id: "researcher", name: "Researcher", responsibility: "Collects sample sources and groups them by relevance." },
  { id: "verifier", name: "Verifier", responsibility: "Reviews competing claims and tracks uncertainties." },
  { id: "synthesizer", name: "Synthesizer", responsibility: "Organizes the findings into an editorial report." },
];

const methodSources: ResearchSource[] = [
  { id: "1", title: "The Turing Way", domain: "book.the-turing-way.org", type: "Documentation", excerpt: "An open handbook on reproducible, ethical, and collaborative research. This sample reference illustrates where a team might document its methods.", url: "https://book.the-turing-way.org/", verification: "Illustrative" },
  { id: "2", title: "PRISMA Statement", domain: "prisma-statement.org", type: "Website", excerpt: "A reporting framework for systematic reviews. This sample reference shows how screening decisions could be recorded.", url: "https://www.prisma-statement.org/", verification: "Illustrative" },
  { id: "3", title: "Cochrane Handbook", domain: "cochrane.org", type: "Documentation", excerpt: "A handbook on systematic reviews. This sample uses it as a methodology reference for assessing the evidence behind a claim.", url: "https://www.cochrane.org/authors/handbooks-and-manuals/handbook", verification: "Illustrative" },
  { id: "4", title: "Appraising the scope of a claim", domain: "Axiom demo fixture", type: "Article", excerpt: "Illustrative note: record the population, setting and time period before attempting to generalize a finding.", verification: "Illustrative" },
];

export const agentSources: ResearchSource[] = [
  { id: "1", title: "About GitHub Copilot", domain: "docs.github.com", type: "Documentation", excerpt: "GitHub describes how a coding agent can take on an issue and return a pull request for review.", url: "https://docs.github.com/en/copilot/get-started/about-github-copilot", verification: "Illustrative" },
  { id: "2", title: "SWE-bench", domain: "arxiv.org", type: "Research paper", excerpt: "A benchmark for evaluating patches against tasks derived from issues in open-source repositories.", url: "https://arxiv.org/abs/2310.06770", verification: "Illustrative" },
  { id: "3", title: "Developer productivity study", domain: "metr.org", type: "Research paper", excerpt: "METR’s randomized study measured how access to early-2025 AI tools affected task completion time for experienced open-source developers.", url: "https://metr.org/Early_2025_AI_Experienced_OS_Devs_Study-paper.pdf", verification: "Illustrative" },
  { id: "4", title: "Measuring review effort", domain: "Axiom demo fixture", type: "Article", excerpt: "Example evaluation note: track review time, follow-up edits, and whether tests catch behavior changes.", verification: "Illustrative" },
];

function isAgentExample(question: string) {
  return question.toLowerCase() === examples[0].question.toLowerCase();
}

export function getSources(question: string) {
  return isAgentExample(question) ? agentSources : methodSources;
}

const agentReport: ResearchReport = { sections: [
  { id: "summary", title: "Executive summary", markdown: "Coding agents can take on a scoped issue and return a proposed change for review [1](#source-1). This sample report explores how a team could evaluate those handoffs across implementation, testing, and human review." },
  { id: "findings", title: "Key findings", markdown: "- **Make tasks testable.** Define the expected behavior and what a reviewer should check.\n- **Check the patch.** SWE-bench illustrates how tests can evaluate proposed changes against real repository issues [2](#source-2).\n- **Track total effort.** Include time spent giving instructions, inspecting the diff, and correcting the result [4](#source-4)." },
  { id: "analysis", title: "Detailed analysis", markdown: "An issue can enter the workflow with clear acceptance criteria. An agent can prepare a patch and testing notes, and a maintainer can inspect the diff and decide whether to merge it [1](#source-1). A useful evaluation records where a person had to intervene, so apparent gains from drafting can be compared with review and rework." },
  { id: "perspectives", title: "Competing perspectives", markdown: "Tool documentation describes which parts of the workflow can be delegated [1](#source-1). A benchmark asks whether a patch solves a bounded problem [2](#source-2). A randomized productivity study asks how access to tools affects the time developers need for their actual tasks [3](#source-3). The three approaches answer different questions." },
  { id: "limitations", title: "Limitations and uncertainties", markdown: "Benchmarks cover selected repositories and tasks. The cited productivity study tested early-2025 tools with experienced open-source developers [3](#source-3). Those results apply to the study setup. This fixed demo offers an example of how to contextualize the evidence." },
  { id: "conclusion", title: "Conclusion", markdown: "A team evaluating coding agents could start with well-scoped issues and compare time to an accepted change, test results, and review effort across similar tasks [4](#source-4). A follow-up could explore how those measures vary by repository familiarity." },
  { id: "references", title: "References", markdown: "1. [About GitHub Copilot](#source-1)\n2. [SWE-bench](#source-2)\n3. [Developer productivity study](#source-3)\n4. [Measuring review effort · Axiom demo fixture](#source-4)" },
] };

export function makeReport(question: string): ResearchReport {
  if (isAgentExample(question)) return agentReport;
  const query = question.replace(/[\\`*_{}\[\]()#+.!|<>~]/g, "\\$&").replace(/\s+/g, " ");
  return { sections: [
    { id: "summary", title: "Executive summary", markdown: `This illustrative report outlines how a research team could investigate the following question.\n\n> **${query}**\n\nA useful first step is to define the terms, identify the evidence needed to answer the question, and document what remains uncertain. See the example methods reference [1](#source-1).` },
    { id: "findings", title: "Key findings", markdown: "- **Set the scope.** Write down the time period, context, and outcomes that matter.\n- **Track inclusion decisions.** Capture why each source enters the evidence set [2](#source-2).\n- **Separate evidence from inference.** Assign a confidence level only after reviewing the underlying material [3](#source-3)." },
    { id: "analysis", title: "Detailed analysis", markdown: "The sample workflow moves through planning, collection, verification, and synthesis. At each stage, record what changed and why. A reproducible trail helps a reader judge the quality of each decision [1](#source-1)." },
    { id: "perspectives", title: "Competing perspectives", markdown: "One approach favors broad discovery to capture uncommon explanations. Another narrows the scope to comparable studies or measurements. The former may surface useful leads, while the latter makes it easier to evaluate the strength of a specific claim." },
    { id: "limitations", title: "Limitations and uncertainties", markdown: "These are demonstration fixtures. A live evidence search would need topic-specific sources, independent verification, and a review of missing evidence. This sample offers a research outline for the submitted question." },
    { id: "conclusion", title: "Conclusion", markdown: "During a real investigation, build an evidence table and link each substantive claim to the material that supports it. Use the follow-up field below to explore a narrower line of inquiry in the demo." },
    { id: "references", title: "References", markdown: "1. [The Turing Way](#source-1)\n2. [PRISMA Statement](#source-2)\n3. [Cochrane Handbook](#source-3)" },
  ] };
}
