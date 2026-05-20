import { Route, Routes } from "react-router-dom";
import Example from "./pages/Example";
import Home from "./pages/Home";
import Project from "./pages/Project";
import ProjectAnalysis from "./pages/ProjectAnalysis";
import VisualizationShowcase from "./pages/VisualizationShowcase";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/projects/:projectId" element={<Project />} />
      <Route path="/projects/:projectId/analysis" element={<ProjectAnalysis />} />
      <Route path="/example" element={<Example />} />
      <Route path="/visualization-showcase" element={<VisualizationShowcase />} />
    </Routes>
  );
}

export default App;
