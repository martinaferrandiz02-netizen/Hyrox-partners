// Publica el calendario en la web (public/calendario.json) para que la app lo descargue al abrirse.
// Así, para añadir una carrera basta con actualizar src/data/calendario.json y subir la web.
import { copyFileSync } from 'node:fs'
copyFileSync('src/data/calendario.json', 'public/calendario.json')
