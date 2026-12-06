import argparse
import json
from pathlib import Path

from app.core.config import Settings
from app.main import create_app


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Export the API contract without running a server"
    )
    parser.add_argument("output", type=Path)
    output = Path(str(parser.parse_args().output))
    schema = create_app(
        Settings(environment="local", database_url=None, cors_origins=[])
    ).openapi()
    output.write_text(json.dumps(schema, indent=2, sort_keys=True) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
