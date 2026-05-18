import { Route, Routes } from "react-router-dom";
import BugsProbability from "./pages/BugsProbability";
import DesignSmells from "./pages/DesignSmells";
import Example from "./pages/Example";
import Home from "./pages/Home";
import Project from "./pages/Project";
import VisualizationShowcase from "./pages/VisualizationShowcase";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/projects/:projectId" element={<Project />} />
      <Route path="/projects/:projectId/design-smells" element={<DesignSmells />} />
      <Route path="/projects/:projectId/bugs-probability" element={<BugsProbability />} />
      <Route path="/example" element={<Example />} />
      <Route path="/visualization-showcase" element={<VisualizationShowcase />} />
    </Routes>
  );
}

export default App;
