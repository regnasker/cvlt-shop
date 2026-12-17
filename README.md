# CVLT · camisetas de culto

Tienda de camisetas de cine de culto y terror. Astro + TypeScript + Material UI (islas de React).

## Puesta en marcha

```sh
nvm use          # Node 22 (Astro 7 exige >= 22.23.4)
npm install
npm run dev      # http://localhost:4321
```

| Comando           | Acción                                   |
| :---------------- | :--------------------------------------- |
| `npm run dev`     | Servidor de desarrollo                   |
| `npm run build`   | Build estático en `./dist/`              |
| `npm run preview` | Sirve el build localmente                |
| `npm run check`   | Comprobación de tipos (`astro check`)    |

## Páginas

| Ruta         | Contenido                                                        |
| :----------- | :--------------------------------------------------------------- |
| `/`          | Última novedad (el drop más reciente) y lanzamientos recientes   |
| `/camisetas` | Catálogo en cuadrícula con selector de talla y "Añadir a la cesta" |
| `/checkout`  | Pasarela de pago: selección múltiple de camisetas, cantidades, tallas y resumen |

El carrito se guarda en `localStorage`. El pago está preparado para Stripe en `src/lib/payments.ts` (por ahora devuelve "próximamente").
