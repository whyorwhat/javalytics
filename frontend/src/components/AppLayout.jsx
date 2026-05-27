import { Link, Outlet } from "react-router-dom";
import logo from "../assets/logo-javalytics.png";

function AppLayout() {
    return (
        <div className="min-h-screen bg-gradient-to-b from-cyan-50/60 via-slate-50 to-slate-50 text-slate-900">
            <nav className="fixed inset-x-0 top-0 z-40 flex h-20 items-center justify-between gap-3 border-b border-cyan-100 bg-white/95 px-4 py-2 shadow-sm shadow-cyan-900/5 sm:px-6 lg:px-20">
                <Link
                    to="/"
                    aria-label="Go to home page"
                    className="flex shrink-0 items-center justify-center gap-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34768f] focus-visible:ring-offset-2 sm:justify-start"
                >
                    <img
                        src={logo}
                        alt="Javalytics logo"
                        className="h-14 w-14 object-contain"
                    />
                    <span className="text-xl font-bold text-[#34768f] sm:text-2xl">
                        Javalytics
                    </span>
                </Link>

                <div className="flex min-w-0 flex-wrap items-center justify-end gap-1 sm:gap-3">
                    <button className="rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:bg-cyan-50 hover:text-[#34768f] sm:px-4">
                        References
                    </button>

                    <button className="rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:bg-cyan-50 hover:text-[#34768f] sm:px-4">
                        Authors
                    </button>

                    <button className="rounded-lg border border-[#34768f] bg-cyan-50/60 px-2 py-2 text-sm font-semibold text-[#34768f] hover:bg-[#34768f] hover:text-white sm:px-4">
                        About
                    </button>
                </div>
            </nav>

            <div className="pt-20">
                <Outlet />
            </div>
        </div>
    );
}

export default AppLayout;
