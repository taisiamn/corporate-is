from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.management import call_command
from django.test import SimpleTestCase


class OpenAPIContractTests(SimpleTestCase):
    def test_openapi_schema_is_valid(self):
        with TemporaryDirectory() as directory:
            schema_path = Path(directory) / "schema.yaml"

            call_command(
                "spectacular",
                "--validate",
                "--fail-on-warn",
                "--file",
                str(schema_path),
            )

            self.assertTrue(schema_path.exists())

            schema = schema_path.read_text()

            for endpoint in (
                "/api/auth/me/",
                "/api/cart/merge/",
                "/api/orders/",
                "/api/manager/orders/",
            ):
                with self.subTest(endpoint=endpoint):
                    self.assertIn(endpoint, schema)
