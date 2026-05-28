import logo from "../assets/logo-javalytics.png";
import { Link } from "react-router-dom";
import {BiRightArrow} from "react-icons/bi";

function About() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <section className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <img
              src={logo}
              alt="Javalytics logo"
              className="h-52 w-52 object-contain"
            />
            <h1 className="mt-2 text-4xl font-bold text-slate-950">
              Javalytics
            </h1>
            <p className="mt-2 text-sm font-semibold uppercase text-cyan-700">
              About the Tool
            </p>
          </div>

          <div className="mt-8 space-y-5 text-base leading-7 text-slate-700">
            <p>
              Javalytics is a tool which provides the users with the functionality to better understand the structure and health of their Java systems.
              The tool utilizes various machine learning techniques to compute a number of metrics which provide an insight into the health of the system being analyzed.
              Such metrics range from ones connected to method analysis to ones calculating bug probabilities and detecting design smells.
              They are then visualised in different ways through the intuitive UI across a number of panels and are used to provide the users with personalized data on how to
              improve the architecture of their systems in terms of maintainability, coupling, overall structure, and other aspects of developing a maintanable and future-proof system.
            </p>

            <p>
              Built using Python, FastAPI, React, ElasticSearch, Docker, and MongoDB.
            </p>

            <p>
              Developed as a course project for the Visual Analytics course at Università della Svizzera italiana in Lugano, Switzerland in the spring semester of 2026, by Simone Cotardo, Luca Beltrami, Dimitar Slavov.
            </p>
          </div>

          <div className="mt-8 flex justify-center">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg bg-[#285d70] px-5 py-3 text-sm font-semibold text-white hover:bg-[#34768f]"
            >
              Go to dashboard
              <BiRightArrow />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

export default About;
