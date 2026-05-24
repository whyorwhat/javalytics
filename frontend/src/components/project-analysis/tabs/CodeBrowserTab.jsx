import {useEffect, useState} from "react";
import Editor from "@monaco-editor/react";
import {CornerUpLeft, FileCode2, Folder, Search} from "lucide-react";
import {getRepositoryFile, getRepositoryTree, searchRepository} from "../../../services/apis.js";

function parent(path){
    const parts = path.split("/").filter(Boolean);
    parts.pop();
    return parts.join("/");
}

function renderMarks(value = "") {
  // Elasticsearch sends highlight snippets with <em> tags. Render only those
  // tiny marks as HTML-ish UI instead of trusting the whole string as markup.
  return value.split(/(<em>|<\/em>)/).map((part, index, arr) => {
    if (part === "<em>" || part === "</em>") return null;

    const isHighlighted = arr[index - 1] === "<em>";

    return isHighlighted ? (
        <mark key={index} className="rounded bg-yellow-200 px-0.5">
          {part}
        </mark>
    ) : (
        part
    );
  });
}

function directoryForPackage(path, packageName) {
    const packagePath = packageName.replaceAll(".", "/");
    const index = path.indexOf(`${packagePath}/`);
    return index >= 0 ? path.slice(0, index + packagePath.length) : parent(path);
}

function targetMatch(results, target) {
    if (target.type === "package") {
        return results.find((result) =>
            result.path.includes(`${target.name.replaceAll(".", "/")}/`),
        ) || results[0];
    }

    const className = target.name.split(".").pop();
    return results.find((result) =>
        result.path.endsWith(`/${className}.java`) || result.path === `${className}.java`,
    ) || results[0];
}

function CodeBrowserTab({projectId, target}){
    const [currentPath, setCurrentPath] = useState("");
    const [items, setItems] = useState([]);
    const [file, setFile] = useState(null);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);

    async function openDirectory(path = ""){
        try {
            const data = await getRepositoryTree(projectId, path);
            setCurrentPath(data.path);
            setItems(data.items);
        } catch (err) {
            console.log(err.message);
        }
    }

    async function openFile(path){
        try {
            setFile(await getRepositoryFile(projectId, path));
        } catch (err) {
          console.log(err.message);
        }
    }

    async function runSearch(event){
        event.preventDefault();
        if ( !query.trim() ) {
            setResults([]);
            return;
        }
        try {
            const data = await searchRepository(projectId, query);
            setResults(data.results);
            if ( data.results[0] ) {
                // Search should feel like a code browser, not just a result list:
                // open the first hit right away so there is something to read.
                await openFile(data.results[0].path);
            }
        } catch (err) {
            console.log(err.message);
        }
    }

    useEffect(() => {
        if (target?.name) {
            return;
        }

        let ignore = false;

        async function loadRoot(){
            try {
                const data = await getRepositoryTree(projectId, "");
                if ( !ignore ) {
                    setCurrentPath(data.path);
                    setItems(data.items);
                    setFile(null);
                    setResults([]);
                }
            } catch (err) {
                if ( !ignore ) {
                  console.log(err.message);
                }
            }
        }

        loadRoot();

        return () => {
            ignore = true;
        };
    }, [projectId, target?.name]);

    useEffect(() => {
        if (!target?.name) {
            return;
        }

        let ignore = false;

        async function openTarget(){
            try {
                const searchText = target.type === "class"
                    ? `${target.name.split(".").pop()}.java`
                    : target.name;
                setQuery(searchText);
                const data = await searchRepository(projectId, searchText, 50);
                if (ignore) {
                    return;
                }

                const match = targetMatch(data.results, target);
                setResults(data.results);

                if (!match) {
                    return;
                }

                if (target.type === "package") {
                    // For package clicks, landing in the folder is less jarring
                    // than opening a random class inside it.
                    await openDirectory(directoryForPackage(match.path, target.name));
                } else {
                    await openDirectory(parent(match.path));
                    await openFile(match.path);
                }
            } catch (err) {
                if (!ignore) {
                    console.log(err.message);
                }
            }
        }

        openTarget();

        return () => {
            ignore = true;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId, target]);

    return (
        <div className="grid gap-4 grid-cols-[280px_1fr]">
            {/* Side bar */}
            <div className="rounded-lg border border-cyan-100 bg-white shadow-sm shadow-cyan-900/5">
                {/* Top Side bar */}
                <div className="flex items-center justify-between gap-2 border-b border-cyan-100 bg-cyan-50/50 px-4 py-3">
                    <p className="overflow-y-auto text-sm font-semibold text-slate-950">{currentPath || "/"}</p>
                    {currentPath && (
                        <button
                            className="rounded-md p-1.5 text-[#34768f] hover:bg-cyan-100"
                            type="button"
                            title="Back to parent folder"
                            onClick={() => openDirectory(parent(currentPath))}
                        >
                            <CornerUpLeft className="h-4 w-4"/>
                        </button>
                    )}
                </div>

                {/* File/Directory list */}
                <div className="max-h-180 overflow-auto p-2">
                    {items.map((item) => (
                        <button
                            className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-slate-100 ${
                                file?.path === item.path ? "bg-cyan-50 text-slate-950 ring-1 ring-cyan-100" : "text-slate-700"
                            }`}
                            key={item.path}
                            type="button"
                            onClick={() => item.type === "directory"
                                ? openDirectory(item.path)
                                : openFile(item.path)}
                        >
                            {item.type === "directory" ? (
                                <Folder className="h-4 w-4 text-[#34768f]"/>
                            ) : (
                                <FileCode2 className="h-4 w-4 text-slate-500"/>
                            )}
                            <span className="truncate">{item.name}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Search */}
            <div className="space-y-4">
                <section className="rounded-lg border border-cyan-100 bg-white p-4 shadow-sm shadow-cyan-900/5">
                    <div className="mb-4">
                        <h2 className="text-base font-semibold text-slate-950">Code browser</h2>
                        <p className="mt-1 max-w-3xl text-sm text-slate-600">
                            Browse and search the repository source code to inspect the packages and classes highlighted in the metric tabs.
                        </p>
                    </div>

                    <form className="flex gap-3" onSubmit={runSearch}>
                        <label className="relative flex-1">
                            <input
                                className="h-11 w-full rounded-md border border-slate-300 px-3 text-sm focus:border-[#34768f] focus:outline-none focus:ring-2 focus:ring-cyan-100"
                                placeholder="Search code..."
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </label>
                        <button
                            className="inline-flex h-11 items-center gap-2 rounded-md bg-[#34768f] px-4 text-sm font-semibold text-white shadow-sm shadow-cyan-900/20 hover:bg-[#285d70]"
                            type="submit">
                            <Search className="h-4 w-4"/>
                            Search
                        </button>
                    </form>

                    {results.length > 0 && (
                        <div className="mt-4 grid max-h-60 gap-2 overflow-y-auto">
                            {results.map((result) => (
                                <button
                                    className="rounded-md border border-slate-200 p-3 text-left hover:border-[#34768f] hover:bg-cyan-50/40"
                                    key={result.path}
                                    type="button"
                                    onClick={() => openFile(result.path)}
                                >
                                    <p className="truncate text-sm font-semibold text-slate-950">{result.path}</p>
                                    {result.preview && (
                                        <p className="mt-1 font-mono text-xs text-slate-600">{renderMarks(result.preview)}</p>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                {/* File viewer */}
                <section className="overflow-hidden rounded-lg border border-cyan-100 bg-white shadow-sm shadow-cyan-900/5">
                    <div className="flex min-h-12 items-center justify-between border-b border-cyan-100 bg-slate-50 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-slate-950">{file?.path || "Select a file"}</p>
                    </div>

                    {file ? (
                        <Editor
                            height="620px"
                            language={file.language}
                            options={{automaticLayout: true, fontSize: 13, readOnly: true, minimap: {enabled: true}}}
                            theme="vs-light"
                            value={file.content}
                        />
                    ) : (
                        <div className="flex h-160 items-center justify-center text-sm text-slate-500">
                            Open a file or search for code
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default CodeBrowserTab;
