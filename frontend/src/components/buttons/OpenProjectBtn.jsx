import { Link } from "react-router-dom";

export default function OpenProjectBtn({ projectId }) {
  return (
      <Link
          className="inline-flex w-full justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#34768f] hover:text-[#34768f] sm:w-auto"
          to={`/projects/${projectId}`}
      >
        Open
      </Link>
  );
}
