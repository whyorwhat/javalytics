import GitHubImportForm from "../components/GitHubImportForm";

function Home() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-9 text-slate-900 sm:px-10 lg:px-20 lg:py-14">
      <section className="mb-8 max-w-4xl">
        <div>
          <h1 className="text-4xl font-bold leading-none text-slate-950 sm:text-6xl lg:text-7xl">
            Javalytics
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            Import a public GitHub repository
          </p>
        </div>
      </section>

      <GitHubImportForm />
    </main>
  );
}

export default Home;
