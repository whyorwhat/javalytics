import { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import logo from "../assets/logo-javalytics.png";
import AppModal from "./project-analysis/modals/AppModal.jsx";
import AuthorsModal from "./project-analysis/modals/AuthorsModal.jsx";
import ReferencesModal from "./project-analysis/modals/ReferencesModal.jsx";

function AppLayout() {
    const [openModal, setOpenModal] = useState(null);

    return (
        <div className="min-h-screen bg-gradient-to-b from-cyan-50/60 via-slate-50 to-slate-50 text-slate-900">
            <nav className="fixed inset-x-0 top-0 z-40 flex h-20 items-center justify-between gap-3 border-b border-[#285d70] bg-[#285d70] px-4 py-2 shadow-sm shadow-cyan-950/20 sm:px-6 lg:px-20">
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
                    <span className="text-xl font-bold text-white sm:text-2xl">
                        Javalytics
                    </span>
                </Link>

                <div className="flex min-w-0 flex-wrap items-center justify-end gap-1 sm:gap-3">
                    <button
                        className="rounded-lg px-2 py-2 text-sm font-medium text-cyan-50/85 hover:bg-white/10 hover:text-white sm:px-4"
                        type="button"
                        onClick={() => setOpenModal("references")}
                    >
                        References
                    </button>

                    <button
                        className="rounded-lg px-2 py-2 text-sm font-medium text-cyan-50/85 hover:bg-white/10 hover:text-white sm:px-4"
                        type="button"
                        onClick={() => setOpenModal("authors")}
                    >
                        Authors
                    </button>

                    <Link
                        to="/about"
                        className="rounded-lg border border-white/50 bg-white px-2 py-2 text-sm font-semibold text-[#285d70] hover:bg-cyan-50 sm:px-4"
                    >
                        About
                    </Link>
                </div>
            </nav>

            <div className="pt-20">
                <Outlet />
            </div>

            {openModal === "references" && (
                <AppModal
                    id="references-modal-title"
                    maxWidthClassName="w-[min(96vw,672px)]"
                    title="References"
                    onClose={() => setOpenModal(null)}
                >
                    <ReferencesModal />
                </AppModal>
            )}
            {openModal === "authors" && (
                <AppModal
                    id="authors-modal-title"
                    maxWidthClassName="w-[min(96vw,576px)]"
                    title="Authors"
                    onClose={() => setOpenModal(null)}
                >
                    <AuthorsModal />
                </AppModal>
            )}
        </div>
    );
}

export default AppLayout;
