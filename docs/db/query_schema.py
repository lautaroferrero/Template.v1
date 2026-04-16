"""
Utilidad para consultar el esquema de base de datos sin leer el JSON completo.
Uso:
  python query_schema.py --modulo SEGURIDAD
  python query_schema.py --tablas USUARIOS ROLES
  python query_schema.py --buscar "usuario"
  python query_schema.py --modulo SEGURIDAD --sin-campos
  python query_schema.py --modulo SEGURIDAD --output resultado.json
"""

import argparse
import json
import os
import sys

SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.json")


def load_schema() -> dict:
    with open(SCHEMA_PATH, encoding="utf-8") as f:
        return json.load(f)


def get_module(schema: dict, module_name: str, sin_campos: bool) -> dict:
    modules = schema.get("modules", {})
    key = module_name.upper()
    if key not in modules:
        print(f"Módulo '{key}' no encontrado. Módulos disponibles: {list(modules.keys())}")
        return {}
    result = modules[key]
    if sin_campos:
        result = {
            table: {k: v for k, v in meta.items() if k != "fields"}
            for table, meta in result.items()
        }
    return result


def get_tables(schema: dict, table_names: list[str]) -> dict:
    modules = schema.get("modules", {})
    result = {}
    for module in modules.values():
        for table_name, table_data in module.items():
            if table_name.upper() in [t.upper() for t in table_names]:
                result[table_name] = table_data
    return result


def search(schema: dict, text: str) -> dict:
    modules = schema.get("modules", {})
    result = {}
    text_lower = text.lower()
    for module_name, module in modules.items():
        for table_name, table_data in module.items():
            match = text_lower in table_name.lower()
            if not match:
                for field in table_data.get("fields", []):
                    if text_lower in str(field).lower():
                        match = True
                        break
            if match:
                result[f"{module_name}.{table_name}"] = table_data
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description="Consulta el esquema de BD.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--modulo", type=str, help="Nombre del módulo")
    group.add_argument("--tablas", nargs="+", type=str, help="Nombres de tablas")
    group.add_argument("--buscar", type=str, help="Texto libre a buscar")
    parser.add_argument("--sin-campos", action="store_true", help="Omite la lista de campos")
    parser.add_argument("--output", type=str, help="Archivo de salida JSON")
    args = parser.parse_args()

    schema = load_schema()

    if args.modulo:
        data = get_module(schema, args.modulo, args.sin_campos)
    elif args.tablas:
        data = get_tables(schema, args.tablas)
    else:
        data = search(schema, args.buscar)

    output = json.dumps(data, ensure_ascii=False, indent=2)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(output)
        print(f"Resultado guardado en: {args.output}")
    else:
        print(output)


if __name__ == "__main__":
    main()
