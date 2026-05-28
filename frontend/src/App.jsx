import { Route, Routes } from "react-router-dom";
import About from "./pages/About.jsx";
import Home from "./pages/Home";
import ProjectAnalysis from "./pages/ProjectAnalysis.jsx";
import VisualizationShowcase from "./pages/VisualizationShowcase";
import AppLayout from "./components/AppLayout.jsx";

function App() {
  return (
      <Routes>
          {/* Navbar on all pages */}
          <Route element={<AppLayout />}>
              {/* Pages */}
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/projects/:projectId" element={<ProjectAnalysis />} />
              <Route path="/projects/:projectId/analysis" element={<ProjectAnalysis />} />
              <Route path="/visualization-showcase" element={<VisualizationShowcase />} />
          </Route>

      </Routes>
  );
}

export default App;
