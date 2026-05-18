import { Link } from "react-router-dom";

export default function OpenDashboardBtn({
                                           text= "",
                                           className = "",
                                           icon: Icon,
                                           to }) {
  return (
    <Link
      className={`inline-flex items-center gap-2 justify-center rounded-md bg-blue-500 p-5 font-bold text-white hover:bg-blue-600 ${className}`}
      to={to}
    >
      <Icon className="h-5 w-5" />
      {text}
    </Link>
  );
}
