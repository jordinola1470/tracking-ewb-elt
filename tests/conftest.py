import pytest
from infrastructure.database import get_connection


# Infrastructure / Settings
@pytest.fixture(scope="function")
def db_conn():
    connection = get_connection()
    yield connection
    connection.close()

