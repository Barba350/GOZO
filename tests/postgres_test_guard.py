"""Protege las pruebas de escritura: únicamente PostgreSQL local desechable."""
import os

_LOOPBACK = {"localhost", "127.0.0.1", "::1"}


def require_test_database(database, *, check_dsn=False):
    if (os.environ.get("GOZO_DB_PROVIDER", "PostgreSQL") != "PostgreSQL"
            or os.environ.get("GOZO_ALLOW_TEST_DATABASE") != "true"):
        raise SystemExit("Configura exclusivamente PostgreSQL de prueba.")
    connection = os.environ.get("GOZO_POSTGRES_CONNECTION", "")
    try:
        pairs = [part.split("=", 1) for part in connection.split(";") if part.strip()]
        settings = {key.strip().lower(): value.strip() for key, value in pairs}
    except ValueError:
        raise SystemExit("Cadena de prueba inválida.") from None
    host = settings.get("host")
    port = settings.get("port", "5432")
    if host not in _LOOPBACK or settings.get("database") != database:
        raise SystemExit(f"Solo se permite {database} en PostgreSQL local; no se ejecutarán pruebas sobre bases externas.")
    if check_dsn:
        from psycopg.conninfo import conninfo_to_dict
        dsn = conninfo_to_dict(os.environ["GOZO_TEST_PG_DSN"])
        if (dsn.get("host") != host or dsn.get("dbname") != database
                or str(dsn.get("port", "5432")) != port):
            raise SystemExit("La conexión de verificación debe apuntar a la misma base de prueba.")
