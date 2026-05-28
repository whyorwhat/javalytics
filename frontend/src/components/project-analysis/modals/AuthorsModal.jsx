import { UserRound } from "lucide-react";
import {FaGithub} from "react-icons/fa6";
import {FaLinkedin} from "react-icons/fa";

const developers = [
  {
    name: "Simone Cotardo",
    github: "https://github.com/whyorwhat",
    linkedin: "https://linkedin.com/in/simone-cotardo",
  },
  {
    name: "Luca Beltrami",
    github: "https://github.com/Loca0307",
    linkedin: "https://www.linkedin.com/search/results/all/?keywords=luca%20beltrami",
  },
  {
    name: "Dimitar Slavov",
    github: "https://github.com/dimitars1",
    linkedin: "https://www.linkedin.com/in/dimitar-s/",
  },
];

function DeveloperRow({ developer }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-cyan-50 text-[#285d70]">
          <UserRound className="h-5 w-5" />
        </span>
        <span className="truncate text-sm font-semibold text-slate-950">
          {developer.name}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <a
          aria-label={`${developer.name} GitHub`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:border-[#34768f] hover:text-[#34768f]"
          href={developer.github}
          target="_blank"
          rel="noreferrer"
          title="GitHub"
        >
          <FaGithub />
        </a>
        <a
          aria-label={`${developer.name} LinkedIn`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:border-[#34768f] hover:text-[#34768f]"
          href={developer.linkedin}
          target="_blank"
          rel="noreferrer"
          title="LinkedIn"
        >
          <FaLinkedin />
        </a>
      </div>
    </li>
  );
}

export default function AuthorsModal() {
  return (
    <ul className="grid gap-3">
      {developers.map((developer) => (
        <DeveloperRow developer={developer} key={developer.name} />
      ))}
    </ul>
  );
}
