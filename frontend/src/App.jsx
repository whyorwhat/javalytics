import { Route, Routes } from "react-router-dom";
import Example from "./pages/Example";
import Home from "./pages/Home";
import Project from "./pages/Project";
import ProjectAnalysis from "./pages/ProjectAnalysis";
import VisualizationShowcase from "./pages/VisualizationShowcase";
import AppLayout from "./components/AppLayout.jsx";

function App() {
  return (
      <Routes>
          {/* Navbar on all pages */}
          <Route element={<AppLayout />}>
              {/* Pages */}
              <Route path="/" element={<Home />} />
              <Route path="/projects/:projectId" element={<Project />} />
              <Route path="/projects/:projectId/analysis" element={<ProjectAnalysis />} />
              <Route path="/example" element={<Example />} />
              <Route path="/visualization-showcase" element={<VisualizationShowcase />} />
          </Route>

      </Routes>
  );
}

export default App;
