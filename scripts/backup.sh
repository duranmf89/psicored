#!/bin/sh
# Baja una copia completa de la base de datos real (consultas, equipo, turnos, fotos) a backups/.
# La carpeta backups/ NO se sube a GitHub: tiene datos de pacientes. Guardá las copias en un lugar seguro.
set -e
cd "$(dirname "$0")/.."
mkdir -p backups
f="backups/psicored-$(date +%Y-%m-%d-%H%M).sql"
npx wrangler d1 export psicored --remote --output "$f"
chmod 600 "$f"
echo "Copia guardada en $f"
