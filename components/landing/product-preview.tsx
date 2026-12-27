import ReactMarkdown from "react-markdown";
import { InteractivePreview, PreviewCitation } from "@/components/landing/preview";
import { agentSources, examples, makeReport } from "@/data/research";

const summary = makeReport(examples[0].question).sections[0];

export function ProductPreview() {
  return (
    <InteractivePreview summary={
      <>
        <h4>{summary.title}</h4>
        <ReactMarkdown components={{
          a: ({ href, children }) => {
            const source = agentSources.find((entry) => href === `#source-${entry.id}`);
            return source
              ? <PreviewCitation id={source.id} title={source.title}>{children}</PreviewCitation>
              : <span>{children}</span>;
          },
        }}>{summary.markdown}</ReactMarkdown>
      </>
    } />
  );
}
