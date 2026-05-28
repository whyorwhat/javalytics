import {X} from "lucide-react";

export default function AppModal({
                                     children,
                                     id,
                                     maxWidthClassName = "w-[min(96vw,1280px)]",
                                     onClose,
                                     title,
                                 }){
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6"
            role="presentation"
            onClick={onClose}
        >
            <div
                className={`max-h-[92vh] ${maxWidthClassName} overflow-hidden rounded-2xl bg-slate-50 shadow-[0_24px_80px_rgba(15,23,42,0.28)] outline-none`}
                role="dialog"
                aria-modal="true"
                aria-labelledby={id}
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-cyan-100 bg-white px-5 py-4">
                    <h2 id={id} className="text-lg font-semibold text-slate-950">
                        {title}
                    </h2>
                    <button
                        className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        type="button"
                        aria-label="Close modal"
                        onClick={onClose}
                    >
                        <X className="h-5 w-5"/>
                    </button>
                </div>

                <div className="max-h-[calc(92vh-65px)] overflow-auto p-5">
                    {children}
                </div>
            </div>
        </div>
    );
}
