# Javalytics

## About the Tool
Javalytics is a tool which provides the users with the functionality to better understand the structure and health of their Java systems. The tool utilizes various machine learning techniques to compute a number of metrics which provide an insight into the health of the system being analyzed. Such metrics range from ones connected to method analysis to ones calculating bug probabilities and detecting design smells with the help of trained machine learning models. They are then visualised in different ways through the intuitive UI across a number of panels and are used to provide the users with personalized data on how to improve the architecture of their systems in terms of maintainability, coupling, overall structure, and other aspects of developing a maintanable and future-proof system.  

Built using Python, FastAPI, React, ElasticSearch, Docker, and MongoDB.  

Developed as a course project for the Visual Analytics course at Università della Svizzera italiana in Lugano, CH in the spring semester of 2026, by Simone Cotardo, Luca Beltrami, Dimitar Slavov, and Eduard Bilous.

## Motivation
Today, when more and more systems are being deployed, ensuring they are future-proof is key for the longevity of the system. This includes having a sufficiently architecture of the system which could take the form of good separation of concerns between classes, optimal organization and length of methods in them across packages, optimal length of classes across the different parts of the system, and others. From a software engineering perspective, having a tool which can advise us how to improve the quality of our system is key for the success of the software we deliver to the end users. This is the problem Javalytics solves - providing a reliable analysis of any Java project with a custom approach which helps you get the most out of your system, with a focus on its long-term stability.

## Compatibility
Javalytics can be run on any platform. The only thing you need to do is download/clone the project from [here](https://gitlab.com/usi-si-teaching/msde/2025-2026/visual-analytics/group-projects/group-6/javalytics.git).

## Database Structure
Javalytics uses MongoDB to store the results and retrieve information. It has the following structure of the collections in the database:
- collection `projects` stores repository metadata of the (new) project currently being analyzed
- collection `analyses` stores data from the analysis itself of the project
- collection `benchmarks` stores data from the so-called target or known projects/classes, aka the projects and their metrics the analysis is compared against

## Starting the System
### Starting the Backend
*Note: You must add a .env file containing your MONGO_URI, DATABASE_NAME, and GITHUB_TOKEN to the backend folder of the project.*  

To run the project, run the following commands in your terminal:
```bash
cd pathTo/javalytics/backend

python -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt

uvicorn app.main:app --reload --reload-exclude "repositories/*"
```

### Starting ElasticSearch
To connect to ElasticSearch, follow the steps below:
#### Endpoints
- Kibana: http://localhost:5601/  
- ES: https://localhost:9200

#### Steps
- Start ES cluster:
```bash
cd elastic_search

docker-compose up -d
```

- Check ES is working:
```bash
curl -k -u elastic:{ES_PSW} https://localhost:9200
```

- Stop ES cluster:
```bash
docker-compose down
```

- To delete the network, containers, and volumes when you stop the cluster, specify the -v option:
```bash
docker-compose down -v
```

### Starting the Frontend
```bash
cd pathTo/javalytics/frontend

npm install

npm run dev
```

## Using the Tool
### Loading a Project
Once the system is running, simply copy and paste the GitHub URL of the project you wish to analyze into the search bar to load it into the tool. On this page, you will also be able to see the history of projects you've analyzed in the past.  

### Exploring the Results
Once the project is loaded and its analysis is completed, you will be able to see and inspect the different visualisations of the metrics that have been computed on it, together with messages guiding you how to interpret the different scores, plots, maps, and charts. Divided into three panels, you'll see metrics separated into three categories: base metrics, ones for bug analysis, and ones analyzing design smells.  

Switch between tabs to see the metrics from each category, their visualizations, and personalized messages which apply to your project's health, such as what the reason behind the score may be and how to improve your code and so, the quality of your system.

During the analysis you can also use the support tools we provide on the sidebar, such as a user guide: detailing the metrics and plots with more insight about the calculation derived from the repository data. We also support a full code browser to inspect instantly parts of code reported during the analysis. From the plots, you can just click on a interesting class to inspect the code directly form our system. 

### Exiting the Tool
To exit (stop) the tool, stop it from the terminal. 