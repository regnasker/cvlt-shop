# CVLT · camisetas de culto

Tienda de camisetas de cine de culto y terror con panel de administración.
Astro (modo servidor, Node) + TypeScript + Material UI + SQLite (`node:sqlite`).

## Puesta en marcha

```sh
nvm use                 # Node 22 (Astro 7 exige >= 22.23.4)
npm install
cp .env.example .env    # y pon una ADMIN_PASSWORD de al menos 12 caracteres
npm run dev             # http://localhost:4321
```

La primera vez se crea `data/cvlt.db` con el catálogo. En desarrollo también se generan
**pedidos de ejemplo** para que el dashboard tenga datos (marcados como tales en el panel).
Para empezar de cero, borra la carpeta `data/`.

| Comando           | Acción                                               |
| :---------------- | :--------------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo                               |
| `npm run build`   | Compila el servidor en `./dist/`                     |
| `npm start`       | Arranca el servidor compilado (lee `.env`; `PORT`)   |
| `npm run check`   | Comprobación de tipos (`astro check`)                |

## Variables de entorno

| Variable         | Obligatoria | Por defecto        | Uso                                     |
| :--------------- | :---------: | :----------------- | :-------------------------------------- |
| `ADMIN_PASSWORD` | sí          | —                  | Contraseña del panel (mín. 12 caracteres) |
| `DATABASE_PATH`  | no          | `./data/cvlt.db`   | Fichero SQLite                          |
| `UPLOADS_DIR`    | no          | `./data/uploads`   | Imágenes subidas desde el panel         |

En producción, `data/` (o las rutas que configures) debe estar en un disco persistente.

## Tienda

| Ruta         | Contenido                                                          |
| :----------- | :----------------------------------------------------------------- |
| `/`          | Última novedad (la elegida en el panel) y lanzamientos recientes  |
| `/camisetas` | Catálogo en cuadrícula; admite `?q=` (buscador de la cabecera)     |
| `/checkout`  | Pasarela de pago: selección múltiple, tallas, cantidades y resumen |

## Panel `/cvltist`

| Ruta                          | Contenido                                                      |
| :---------------------------- | :------------------------------------------------------------- |
| `/cvltist`                    | Dashboard: balance neto, KPIs, ingresos por día y últimas ventas |
| `/cvltist/productos`          | Lista de camisetas: stock por talla, novedad, editar, eliminar |
| `/cvltist/productos/nuevo`    | Alta de camiseta                                               |
| `/cvltist/productos/[id]`     | Edición                                                        |
| `/cvltist/envio`              | Portes: tarifa por pedido, envío gratis desde un importe y plazo de entrega |

El carrito se guarda en `localStorage`. El pago está preparado para Stripe en `src/lib/payments.ts`
(por ahora devuelve "próximamente"); las ventas reales se escribirán en la tabla `orders`.
