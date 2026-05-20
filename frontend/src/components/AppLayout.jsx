import { Link, Outlet } from "react-router-dom";
import logo from "../assets/logo-javalytics.png";

function AppLayout() {
    return (
        <main className="min-h-screen bg-slate-50 text-slate-900">
            <nav className="flex items-center justify-between border-b border-slate-200 bg-white px-20 py-1">
                <Link
                    to="/"
                    aria-label="Go to home page"
                    className="flex items-center gap-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34768f] focus-visible:ring-offset-2"
                >
                    <img
                        src={logo}
                        alt="Javalytics logo"
                        className="h-20 w-20 object-contain"
                    />
                    <span className="text-2xl font-bold text-[#34768f]">
                        Javalytics
                    </span>
                </Link>

                <div className="flex items-center gap-3">
                    <button className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#34768f]">
                        References
                    </button>

                    <button className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#34768f]">
                        Authors
                    </button>

                    <button className="rounded-lg border border-[#34768f] px-4 py-2 text-sm font-semibold text-[#34768f] hover:bg-[#34768f] hover:text-white">
                        About
                    </button>
                </div>
            </nav>

            <Outlet />
        </main>
    );
}

export default AppLayout;
