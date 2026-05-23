import { useMemo, useState } from "react";
import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classKey,
  compactLayout,
  number,
  percent,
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

function topRiskyChurnClasses(classes) {
  return [...classes]
    .sort((a, b) => (
      number(b.churn) - number(a.churn) ||
      number(b.bug_probability) - number(a.bug_probability)
    ))
    .slice(0, 20);
}

export default function ClassCommitHistoryChart({ classes, commitHistory }) {
  const commits = commitHistory?.commits ?? [];
  const candidates = useMemo(() => topRiskyChurnClasses(classes), [classes]);
  const [selectedClassKey, setSelectedClassKey] = useState(candidates[0] ? classKey(candidates[0]) : "");
  const selectedClass = candidates.find((item) => classKey(item) === selectedClassKey) ?? candidates[0];

  if (!commits.length || !candidates.length || !selectedClass) {
    return null;
  }

  const selectedNames = new Set([selectedClass.name, classKey(selectedClass)]);
  const commitRows = commits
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
    .reverse();

  return (
    <ChartPanel
      title="Class commit history"
      description="Select a high-churn class and inspect when it changed. Highlighted points indicate that the class has been edited."
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          className="h-10 min-w-72 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
          value={classKey(selectedClass)}
          onChange={(event) => setSelectedClassKey(event.target.value)}
        >
          {candidates.map((item) => (
            <option key={classKey(item)} value={classKey(item)}>
              {item.name} - churn {number(item.churn)}, bug {percent(item.bug_probability)}
            </option>
          ))}
        </select>
      </div>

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

      <ChartNote>
        The selector is limited to the top 20 classes by churn and bug probability.
      </ChartNote>
    </ChartPanel>
  );
}
