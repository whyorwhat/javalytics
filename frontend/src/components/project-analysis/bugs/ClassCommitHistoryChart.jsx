import { useState } from "react";
import {
  ChartPanel,
  Plot,
  chartConfig,
  classKey,
  compactLayout,
} from "../analysisShared.jsx";

function classNamesForCommit(commit) {
  return new Set(
    (commit.files ?? [])
      .map((file) => {
        const className = file.class_name;
        if (!className) {
          return [];
        }

        const packageName = file.package_name;
        return packageName ? [className, `${packageName}.${className}`] : [className];
      })
      .flat(),
  );
}

function commitLabel(commit, index) {
  const hash = String(commit.commit_hash ?? "").slice(0, 7);
  return hash || `commit ${index + 1}`;
}

function commitDate(commit) {
  const value = commit.datetime;
  if (!value) {
    return "";
  }

  return new Date(value).toLocaleDateString();
}

function commitDateValue(commit) {
  return commit.datetime ? new Date(commit.datetime).toISOString() : null;
}

const MIN_SEARCH_LENGTH = 3;

export default function ClassCommitHistoryChart({ classes, commitHistory }) {
  const commits = commitHistory?.commits ?? [];
  const candidates = classes;
  const [classSearch, setClassSearch] = useState("");
  const [selectedClassKey, setSelectedClassKey] = useState("");
  const searchQuery = classSearch.trim().toLowerCase();
  const canSearch = searchQuery.length >= MIN_SEARCH_LENGTH;
  const filteredCandidates = candidates.filter((item) => {
    return canSearch && (
      item.name.toLowerCase().includes(searchQuery) ||
      classKey(item).toLowerCase().includes(searchQuery)
    );
  });
  const visibleCandidates = filteredCandidates.slice(0, 8);
  const selectedClass = filteredCandidates.find((item) => classKey(item) === selectedClassKey) ?? filteredCandidates[0];

  if (!commits.length || !candidates.length) {
    return (
      <ChartPanel
        title="Class commit history"
        description="Select a class and inspect when it changed."
        collapsible={false}
      >
        <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
          No class commit history is available for this project.
        </div>
      </ChartPanel>
    );
  }

  const selectedNames = selectedClass
    ? new Set([selectedClass.name, classKey(selectedClass)])
    : new Set();
  const commitRows = selectedClass
    ? commits
      .map((commit, index) => {
        const changedClasses = classNamesForCommit(commit);
        const changed = [...selectedNames].some((name) => changedClasses.has(name));
        return {
          commit,
          index,
          changed,
          label: commitLabel(commit, index),
          date: commitDate(commit),
          dateValue: commitDateValue(commit),
        };
      })
      .reverse()
    : [];

  return (
    <ChartPanel
      title="Class commit history"
      description="Search classes to inspect its commit history. Highlighted points indicate that the class has been edited."
      collapsible={false}
    >
      <div className="mb-4">
        <input
          className="h-10 w-full max-w-md rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
          type="search"
          placeholder="Search class"
          value={classSearch}
          onChange={(event) => {
            setClassSearch(event.target.value);
            setSelectedClassKey("");
          }}
        />
        {visibleCandidates.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {visibleCandidates.map((item) => {
              const itemKey = classKey(item);
              const isSelected = selectedClass && itemKey === classKey(selectedClass);

              return (
                <button
                  className={`rounded-md border px-3 py-1.5 text-sm font-medium transition ${
                    isSelected
                      ? "border-[#34768f] bg-cyan-50 text-[#34768f]"
                      : "border-slate-200 bg-white text-slate-700 hover:border-[#34768f] hover:text-[#34768f]"
                  }`}
                  key={itemKey}
                  type="button"
                  onClick={() => {
                    setSelectedClassKey(itemKey);
                    setClassSearch(item.name);
                  }}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {!canSearch ? (
        <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
          Type to search for a class
        </div>
      ) : !selectedClass ? (
        <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
          No classes match the search
        </div>
      ) : (
        <div className="h-72">
          <Plot
            data={[
              {
                type: "scatter",
                mode: "markers",
                x: commitRows.map((row) => row.dateValue),
                y: commitRows.map(() => selectedClass.name),
                text: commitRows.map((row) => `${row.label}${row.date ? ` - ${row.date}` : ""}`),
                marker: {
                  color: commitRows.map((row) => (row.changed ? "#e11d48" : "#cbd5e1")),
                  size: commitRows.map((row) => (row.changed ? 16 : 8)),
                  line: {
                    color: commitRows.map((row) => (row.changed ? "#881337" : "#94a3b8")),
                    width: commitRows.map((row) => (row.changed ? 2 : 1)),
                  },
                },
                customdata: commitRows.map((row) => (row.changed ? "changed" : "unchanged")),
                hovertemplate: "%{text}<br>%{customdata}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              margin: { ...compactLayout.margin, l: 160 },
              xaxis: { title: "Commit date", type: "date", gridcolor: "#e2e8f0" },
              yaxis: { automargin: true },
            }}
            config={chartConfig}
            className="h-full w-full"
            useResizeHandler
          />
        </div>
      )}
    </ChartPanel>
  );
}
