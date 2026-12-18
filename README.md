# CVLT · camisetas de culto

Tienda de camisetas de cine de culto y terror con panel de administración.
Astro (modo servidor, Node) + TypeScript + Material UI + SQLite (`node:sqlite`).

## Puesta en marcha

```sh
nvm use                 # Node 22 (Astro 7 exige >= 22.23.4)
npm install
echo 'ADMIN_PASSWORD=una-clave-de-12-o-mas' > .env
npm run dev             # http://localhost:4321
```

La primera vez se crea `data/cvlt.db` con el catálogo y sin pedidos. Para empezar de cero,
borra la carpeta `data/`.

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
| `SMTP_URL`       | no          | —                  | SMTP para los correos de pedido (`smtps://usuario:clave@host`) |
| `MAIL_FROM`      | no          | `CVLT <pedidos@cvlt.local>` | Remitente de los correos      |
| `MAIL_OUTBOX_DIR`| no          | `./data/outbox`    | Sin `SMTP_URL`, los correos se guardan aquí como `.eml` |
| `SITE_URL`       | no          | —                  | URL pública; sin ella el correo no lleva enlace al pedido |

En producción, `data/` (o las rutas que configures) debe estar en un disco persistente.

## Tienda

| Ruta         | Contenido                                                          |
| :----------- | :----------------------------------------------------------------- |
| `/`          | Última novedad (la elegida en el panel) y lanzamientos recientes  |
| `/camisetas` | Catálogo en cuadrícula; admite `?q=` (buscador de la cabecera)     |
| `/checkout`  | Pasarela de pago: selección múltiple, datos de envío y facturación, pago simulado |
| `/pedido/<token>` | Recibo del pedido (enlace privado; también llega por correo), con botón «Descargar PDF» |
| `/pedido/<token>/recibo.pdf` | El recibo en PDF (A4, para imprimir o guardar) |

## Panel `/cvltist`

| Ruta                          | Contenido                                                      |
| :---------------------------- | :------------------------------------------------------------- |
| `/cvltist`                    | Dashboard: balance neto, KPIs, ingresos por día y últimas ventas |
| `/cvltist/pedidos`            | Pedidos pendientes, completados y cancelados; búsqueda        |
| `/cvltist/pedidos/[código]`   | Detalle: artículos, cliente, envío, facturación, estado y correo |
| `/cvltist/productos`          | Lista de camisetas: stock por talla, novedad, editar, eliminar |
| `/cvltist/productos/nuevo`    | Alta de camiseta                                               |
| `/cvltist/productos/[id]`     | Edición                                                        |
| `/cvltist/envio`              | Portes: tarifa por pedido, envío gratis desde un importe y plazo de entrega |

El carrito se guarda en `localStorage`. **El pago es simulado** hasta conectar Stripe: el pedido se
registra como pendiente, se descuenta el stock y se envía el correo de confirmación con el código.
