import { useState } from "react";
import { Route, Routes } from "react-router-dom";
import Example from "./pages/Example";

const backendUrl = import.meta.env.VITE_BACKEND_URL;

function Home() {
  const [status, setStatus] = useState("idle");
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  async function testBackend() {
    setStatus("loading");
    setResponse(null);
    setError(null);

    try {
      const res = await fetch(`${backendUrl}/health`);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      setResponse(data);
      setStatus("success");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  return (
    <main>
      <section>
        <h1>Javalytics Dashboard</h1>
        <p>Frontend is running.</p>
      </section>

      <section>
        <p>
          Backend endpoint: <code>{backendUrl}</code>
        </p>

        <button type="button" onClick={testBackend} disabled={status === "loading"}>
          {status === "loading" ? "Testing..." : "Test backend"}
        </button>

        {status === "success" && (
          <pre>{JSON.stringify(response, null, 2)}</pre>
        )}

        {status === "error" && (
          <p className="error">Backend test failed: {error}</p>
        )}
      </section>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/example" element={<Example />} />
    </Routes>
  );
}

export default App;
