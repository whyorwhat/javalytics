import os
from dotenv import load_dotenv
from elasticsearch import Elasticsearch

load_dotenv()

url = os.getenv("ELASTICSEARCH_URL")
username = os.getenv("ELASTICSEARCH_USERNAME")
password = os.getenv("ELASTICSEARCH_PASSWORD")
verify_certs = os.getenv("ELASTICSEARCH_VERIFY_CERTS", "true").lower() == "true"

if username is None or password is None:
    raise RuntimeError("Missing ES credentials")

es = Elasticsearch(
    url,
    basic_auth=(username, password),
    verify_certs=verify_certs,
)

if __name__ == "__main__":
    print(es.info())
