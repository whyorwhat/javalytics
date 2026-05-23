import { Link, Outlet } from "react-router-dom";
import logo from "../assets/logo-javalytics.png";

function AppLayout() {
    return (
        <main className="min-h-screen bg-gradient-to-b from-cyan-50/60 via-slate-50 to-slate-50 text-slate-900">
            <nav className="flex items-center justify-between border-b border-cyan-100 bg-white/95 px-20 py-1 shadow-sm shadow-cyan-900/5">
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
                    <button className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-cyan-50 hover:text-[#34768f]">
                        References
                    </button>

                    <button className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-cyan-50 hover:text-[#34768f]">
                        Authors
                    </button>

                    <button className="rounded-lg border border-[#34768f] bg-cyan-50/60 px-4 py-2 text-sm font-semibold text-[#34768f] hover:bg-[#34768f] hover:text-white">
                        About
                    </button>
                </div>
            </nav>

            <Outlet />
        </main>
    );
}

export default AppLayout;
