"""Carga productos de demostración en la tienda.

Uso:
    python manage.py seed_demo_products           # añade los que falten
    python manage.py seed_demo_products --update  # además actualiza los existentes

Es idempotente: identifica cada producto por su nombre, así que se puede
ejecutar varias veces sin duplicar nada.
"""
import json
import shutil
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from company.models import Product

DEMO_DIR = Path(__file__).resolve().parents[2] / "demo_data"


class Command(BaseCommand):
    help = "Carga productos de demostración (company/demo_data/products.json)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--update",
            action="store_true",
            help="Actualiza precio, stock, descripción e imagen de los productos que ya existen.",
        )

    def handle(self, *args, **options):
        items = json.loads((DEMO_DIR / "products.json").read_text(encoding="utf-8"))
        created = updated = skipped = 0

        for item in items:
            image_name = item.pop("image", None)
            item["amount_usd"] = Decimal(item["amount_usd"])
            product = Product.objects.filter(name=item["name"]).first()

            if product and not options["update"]:
                skipped += 1
                continue

            if product is None:
                product = Product(**item)
                created += 1
            else:
                for field, value in item.items():
                    setattr(product, field, value)
                updated += 1

            if image_name and (not product.image or options["update"]):
                product.image.name = self._install_image(image_name)

            product.save()

        self.stdout.write(self.style.SUCCESS(
            f"Productos demo: {created} creados, {updated} actualizados, {skipped} ya existían."
        ))

    @staticmethod
    def _install_image(image_name):
        """Copia la imagen a MEDIA_ROOT/products/demo/ (una vez) y devuelve su ruta relativa."""
        relative = f"products/demo/{image_name}"
        target = Path(settings.MEDIA_ROOT) / relative
        if not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(DEMO_DIR / "images" / image_name, target)
        return relative
