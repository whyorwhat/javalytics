import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function BackBtn({
                                    text = "Back",
                                    to }) {
  return (
    <Link className="inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-800" to={to}>
      <ArrowLeft className="h-4 w-4" />
      {text}
    </Link>
  );
}
