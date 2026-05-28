import { ExternalLink } from "lucide-react";

const references = [
  {
    title: "Visual Analytics",
    href: "https://search.usi.ch/it/corsi/35268151/visual-analytics",
    text: "Master's Degree course directed by professor D'Ambros M. at Università della Svizzera Italiana",
  },
  {
    title: "Machine Learning 4 SE",
    href: "https://search.usi.ch/courses/35275459/machine-learning-for-software-engineering",
    text: "Master's Degree course directed by professor Tonella P. at Università della Svizzera Italiana.",
  },
];

function ReferenceBox({ reference }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <a
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#285d70] transition hover:text-[#34768f]"
        href={reference.href}
        target="_blank"
        rel="noreferrer"
      >
        {reference.title}
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        <span className="font-semibold text-slate-400">-</span> {reference.text}
      </p>
    </article>
  );
}

export default function ReferencesModal() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {references.map((reference) => (
        <ReferenceBox reference={reference} key={reference.title} />
      ))}
    </div>
  );
}
