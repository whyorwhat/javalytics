## Endpoints
Kibana: http://localhost:5601/
ES: https://localhost:9200

## Getting started
Start ES cluster
```bash
cd elastic_search

docker-compose up -d
```

Check ES is working
```bash
curl -k -u elastic:{ES_PSW} https://localhost:9200
```

Stop ES cluster
```bash
docker-compose down
```

To delete the network, containers, and volumes when you stop the cluster, specify the -v option:
```bash
docker-compose down -v
```