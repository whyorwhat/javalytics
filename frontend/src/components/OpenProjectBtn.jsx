import { FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";

export default function OpenProjectBtn({ className = "", projectId }) {
  return (
    <Link
      className={`inline-flex items-center gap-2 rounded-md bg-blue-500 p-2 text-sm text-white hover:bg-blue-600 ${className}`}
      to={`/projects/${projectId}`}
    >
      <FolderOpen className="h-4 w-4" />
      Open project
    </Link>
  );
}
