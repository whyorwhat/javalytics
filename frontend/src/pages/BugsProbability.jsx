import { useParams } from "react-router-dom";
import BackBtn from "../components/buttons/BackBtn.jsx";

function BugsProbability() {
  const { projectId } = useParams();

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-9 text-slate-900 sm:px-10 lg:px-20 lg:py-14">
      <BackBtn text="Back to project" to={`/projects/${projectId}`} />

      <section className="mt-6 max-w-5xl rounded-lg border border-slate-200 bg-white p-6">
        <p className="mb-2 text-sm font-bold uppercase text-slate-500">Project: {projectId}</p>
        <h1 className="text-2xl font-bold text-slate-950 sm:text-5xl">Bugs probability</h1>

        <div className="mt-6 rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-600">
          Plots will be displayed here
        </div>
      </section>
    </main>
  );
}

export default BugsProbability;
