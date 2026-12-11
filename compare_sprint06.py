"""Compare the final Sprint 06 TEST and PROD databases without writing to them."""

import os
import re
import sys
from contextlib import ExitStack
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url

TABLES = (
    "building",
    "location",
    "organizer",
    "category",
    "event",
    "event_organizer",
    "event_category",
    "event_source",
    "source",
)


def main():
    # Reuse the same environment variables as the ETL notebook.
    load_dotenv()
    required = ("DEV_DB_SERVER", "TEST_DB_NAME", "PROD_DB_URL")
    missing = [name for name in required if not os.environ.get(name)]
    if missing:
        print("Missing environment variables:", ", ".join(missing), file=sys.stderr)
        return 2

    sql_path = Path(__file__).with_name("analyze_database.sql")
    questions = re.split(r"^-- (Q\d+)\.[^\n]*\n", sql_path.read_text(), flags=re.M)
    if questions[1::2] != [f"Q{i}" for i in range(1, 11)]:
        raise ValueError("Expected numbered queries Q1 through Q10")
    queries = zip(questions[1::2], questions[2::2], strict=True)

    test_url = make_url(os.environ["DEV_DB_SERVER"].replace("postgres://", "postgresql://", 1))
    test_url = test_url.set(database=os.environ["TEST_DB_NAME"])
    prod_url = make_url(os.environ["PROD_DB_URL"].replace("postgres://", "postgresql://", 1))
    if (test_url.host, test_url.database) == (prod_url.host, prod_url.database):
        print("TEST and PROD resolve to the same host and database name.", file=sys.stderr)
        return 2

    passed = True
    with ExitStack() as stack:
        connections = []
        for url in (test_url, prod_url):
            engine = create_engine(url)
            stack.callback(engine.dispose)
            connection = stack.enter_context(engine.connect())
            stack.enter_context(connection.begin())
            connection.exec_driver_sql("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
            connections.append(connection)
        test, prod = connections

        print("| Table | TEST | PROD | Match |")
        print("|---|---:|---:|---|")
        for table in TABLES:
            sql = f"SELECT COUNT(*) FROM public.{table}"
            test_count = test.exec_driver_sql(sql).scalar_one()
            prod_count = prod.exec_driver_sql(sql).scalar_one()
            match = test_count == prod_count
            passed &= match
            print(f"| {table} | {test_count} | {prod_count} | {'yes' if match else 'no'} |")

        print("\n| Query | TEST rows | PROD rows | Result |")
        print("|---|---:|---:|---|")
        for label, sql in queries:
            test_result = test.exec_driver_sql(sql)
            prod_result = prod.exec_driver_sql(sql)
            test_rows = test_result.all()
            prod_rows = prod_result.all()
            match = test_result.keys() == prod_result.keys() and test_rows == prod_rows
            passed &= match and bool(prod_rows)
            result = "different" if not match else "empty" if not prod_rows else "equal"
            print(f"| {label} | {len(test_rows)} | {len(prod_rows)} | {result} |")

    return 0 if passed else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        # Avoid printing connection details or a trace that could contain them.
        print(f"Comparison stopped ({type(exc).__name__}). Check the connections and SQL.", file=sys.stderr)
        sys.exit(2)
