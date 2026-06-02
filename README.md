# Javalytics
<p align="center">
  <img src="frontend/src/assets/logo-javalytics.png" alt="Javalytics logo" width="150">
</p>

## About the Tool
Javalytics is a tool which provides the users with the functionality to better understand the structure and health of their Java systems. The tool utilizes various machine learning techniques to compute a number of metrics which provide an insight into the health of the system being analyzed. Such metrics range from ones connected to method analysis to ones calculating bug probabilities and detecting design smells. They are then visualised in different ways through the intuitive UI across a number of panels and are used to provide the users with personalized data on how to improve the architecture of their systems in terms of maintainability, coupling, overall structure, and other aspects of developing a maintanable and future-proof system.  

Built using Python, FastAPI, React, ElasticSearch, Docker, and MongoDB.  

Developed as a course project for the Visual Analytics course at Università della Svizzera italiana in Lugano, CH in the spring semester of 2026, by Simone Cotardo, Luca Beltrami and Dimitar Slavov.

## Motivation
Today, when more and more systems are being deployed, ensuring they are future-proof is key for the longevity of the system. This includes having a sufficiently architecture of the system which could take the form of good separation of concerns between classes, optimal organization and length of methods in them across packages, optimal length of classes across the different parts of the system, and others. From a software engineering perspective, having a tool which can advise us how to improve the quality of our system is key for the success of the software we deliver to the end users. This is the problem Javalytics solves - providing a reliable analysis of any Java project with a custom approach which helps you get the most out of your system, with a focus on its long-term stability.

## Demo

https://github.com/user-attachments/assets/5e5a3108-5b9c-4c1c-9c48-ddfb6f7acde9

Interactive visualizations allow users to explore the analyzed repository. Clicking on a chart element (e.g., a bar) provides direct access to the corresponding source code or package directory.

https://github.com/user-attachments/assets/d3631eee-c4da-40f0-9ca7-caae148f0ff2

The entire repository is indexed, making every file searchable and directly accessible through the Code Browser.

https://github.com/user-attachments/assets/c5abc82b-19bb-45c7-96a2-0c0a0a2ae802

Detailed documentation explains how each metric is computed. A quick reference guide is also available to help interpret metric values and understand their significance.

https://github.com/user-attachments/assets/214b4619-a6d0-4e49-9549-051efececba7

At the class level, users can inspect the modification history of each class, including when it was changed, how frequently it was modified, and the commits involved.

## Compatibility
Javalytics can be run on any platform. The only thing you need to do is download/clone the project.

## Database Structure
Javalytics uses MongoDB to store the results and retrieve information. It has the following structure of the collections in the database:
- collection `projects` stores repository metadata of the (new) project currently being analyzed
- collection `analyses` stores data from the analysis itself of the project
- collection `benchmarks` stores data from the so-called target or known projects/classes, aka the projects and their metrics the analysis is compared against

## Starting the System
### Starting the Backend
*Note: You must add a .env file containing your MONGO_URI, DATABASE_NAME, GITHUB_TOKEN and elasticsearch secrets to the backend folder of the project.*  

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

During the analysis you can also use the support tools we provide on the sidebar, such as a user guide: detailing the metrics and plots with more insight about the calculation derived from the repository data. We also support a full "code browser" to inspect instantly parts of code reported during the analysis. From the plots, you can just click on a interesting class to inspect the code directly form our system. Another support tool the user can use is the "class commits" where the user can select a class, and look at the history of commit changes regarding that class, to have more insight on the past modifications and additions, in order to understand better how to manage that class in the future.

#### Metric and Plot Calculations
The user guide in the analysis view documents how each metric is calculated from repository data and how the plot-specific scores are derived before visualization.

##### Metric calculations
- **Bug probability:** each class receives a probability risk from the stored bug prediction model.
- **Lines of code:** count of non-empty lines in the class.
- **Methods:** number of method and constructor declarations found in the class.
- **Cyclomatic complexity:** starts at 1, then adds conditions, loops, exceptions, and boolean decision operators found in the class.
- **Number of changes:** number of Git commits where the class appears among the changed Java files.
- **Co-change coupling:** for every commit, each pair of changed classes is counted once. The class value is the strongest pair count for that class: the highest number of commits where it changed together with another class.
- **Class risk level:** composite score from bug probability, cyclomatic complexity, lines of code, co-change coupling, and number-of-changes percentile. Bug probability contributes up to 60 points, cyclomatic complexity up to 25, lines of code up to 10, co-change coupling up to 7.5, and number-of-changes up to 5. The final score is capped at 100.

##### Plot calculations
- **Complexity score:** `score = clamp((sum(class complexity) / class count) / 12 x 10, 1, 10)`. The Package inspection stat first averages cyclomatic complexity across all analyzed classes, then scales it to a 1-10 display score.
- **Package avg complexity:** `package avg complexity = sum(class complexity in package) / package class count`. Package-level charts derive this from the class rows because the backend package model stores package totals, churn, and bug probability, but not average complexity.
- **Package health score:** `health = clamp(100 - complexityPenalty - sizePenalty - couplingPenalty - churnPenalty - bugRiskPenalty, 0, 100)`. Penalties are normalized against the project maximum: average complexity up to 25, average LOC per class up to 15, package coupling up to 20, churn up to 15, and average bug probability up to 25.
- **God class severity ranking:** `god rank = class methods / (average class methods + 6 x method standard deviation)`. Only detected god classes are ranked. Higher values mean the class method count is farther beyond the project-specific threshold.
- **Project bug risk overview:** `bucket count = number of classes whose bug probability falls in each risk range`. The pie chart groups classes into Low (0-35%), Medium (35-65%), High (65-80%), and Critical (80-100%).
- **Production vs test code:** `relative balance = (test LOC - production LOC) / (test LOC + production LOC)`. Positive values mean the package has more test LOC; negative values mean it has more production LOC. Test LOC is grouped by declared Java package.
- **Package test availability:** `average package balance = avg((test LOC - production LOC) / (test LOC + production LOC))`. Ranges are -100% to -80% for no test signal, -80% to -50% for thin test support, -50% to -20% for needs review, -20% to 40% for balanced, and 40% or higher for strong coverage.
- **Average class size:** `avg LOC/class = package total LOC / package class count`. The plot shows the top packages by average class size, helping identify packages whose classes may be too large.
- **Package coupling:** `used by packages = count(distinct source packages using classes from target package)`. The calculation uses class-level `used_classes` references. Multiple references from the same source package count once.
- **Package smell heatmap:** `cell value = count of classes in package matching the smell category`. God class uses the detected flag. Large class, many methods, and high complexity use the project-wide 75th percentile thresholds.
- **Most frequently changed packages:** `package change frequency = sum(changes for each class in the package)`. Class-change is the number of commits where that class changed. The package chart shows the packages with more changes.
- **Change impact ranking:** `impact count = number of project classes that reference this class`. References come from `used_classes`. Classes are ranked by incoming project-class references, so higher values mean broader change impact.

### Exiting the Tool
To exit (stop) the tool, stop it from the terminal.  
