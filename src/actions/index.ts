import { ActionError, defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import {
  ORDER_FIELD_LIMITS as LIMIT,
  ORDER_STATUSES,
  POSTAL_CODE_RE,
  PROVINCES,
  normalizePhone,
  provinceFromPostalCode,
} from '../lib/order';
import { MAX_DISCOUNT_PERCENT, MAX_QUANTITY, SIZES, type Size } from '../lib/product';
import { SHIPPING_LIMITS } from '../lib/shipping';
import { checkPassword, requireAdmin, signIn, signOut } from '../server/auth';
import { InvalidImageError, deleteImage, saveImage } from '../server/images';
import { sendOrderEmail } from '../server/mail';
import { OrderRejectedError, getOrderByCode, placeOrder, setOrderStatus } from '../server/orders';
import { allow } from '../server/rateLimit';
import { saveShippingSettings } from '../server/settings';
import {
  createProduct,
  deleteProduct,
  getImageName,
  getProduct,
  newProductId,
  setFeatured,
  updateProduct,
  type ProductInput,
} from '../server/products';

const stockFields = Object.fromEntries(
  SIZES.map((s) => [
    `stock_${s}`,
    z.number({ error: 'Indica las unidades (0 si no está disponible)' }).int('Sin decimales').min(0, 'No puede ser negativo').max(99_999),
  ]),
) as Record<`stock_${Size}`, z.ZodNumber>;

/** Formulario del editor de producto (FormData, admite la imagen). Sin `id` = alta. */
const productForm = z.object({
  id: z.string().nullish(),
  name: z.string({ error: 'El nombre es obligatorio' }).trim().min(2, 'Mínimo 2 caracteres').max(80, 'Máximo 80 caracteres'),
  description: z.string().trim().max(2000, 'Máximo 2000 caracteres').nullish(),
  film: z.string().trim().max(120).nullish(),
  year: z.number().int().min(1888, 'Año no válido').max(2100, 'Año no válido').nullish(),
  director: z.string().trim().max(120).nullish(),
  tagline: z.string().trim().max(160, 'Máximo 160 caracteres').nullish(),
  price: z.number({ error: 'El precio es obligatorio' }).min(0, 'No puede ser negativo').max(10_000, 'Precio demasiado alto'),
  discountPercent: z
    .number({ error: 'Indica el descuento (0 si no hay)' })
    .int('Sin decimales')
    .min(0, 'No puede ser negativo')
    .max(MAX_DISCOUNT_PERCENT, `Máximo ${MAX_DISCOUNT_PERCENT} %`),
  ...stockFields,
  releasedAt: z.string({ error: 'Indica la fecha' }).regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida'),
  isFeatured: z.boolean(),
  image: z.instanceof(File).nullish(),
  removeImage: z.boolean(),
});

const productId = z.object({ id: z.string().min(1) });

const cents = (max: number, label: string) =>
  z
    .number({ error: `Indica ${label}` })
    .int('Máximo dos decimales')
    .min(0, 'No puede ser negativo')
    .max(max, `Máximo ${max / 100} €`);
const days = z
  .number({ error: 'Indica los días' })
  .int('Sin decimales')
  .min(1, 'Mínimo 1 día')
  .max(SHIPPING_LIMITS.maxDays, `Máximo ${SHIPPING_LIMITS.maxDays} días`);

/** Portes de envío (importes ya en céntimos). */
const shippingInput = z
  .object({
    costCents: cents(SHIPPING_LIMITS.maxCostCents, 'el coste'),
    freeShippingEnabled: z.boolean(),
    freeFromCents: cents(SHIPPING_LIMITS.maxFreeFromCents, 'el importe'),
    minDays: days,
    maxDays: days,
  })
  .refine((s) => s.maxDays >= s.minDays, {
    path: ['maxDays'],
    error: 'No puede ser menor que el mínimo',
  })
  .refine((s) => !s.freeShippingEnabled || s.freeFromCents > 0, {
    path: ['freeFromCents'],
    error: 'Indica un importe mayor que 0 o desactiva el envío gratis',
  });

const text = (max: number, required?: string) => {
  const base = z.string().trim().max(max, `Máximo ${max} caracteres`);
  return required ? base.min(1, required) : base.default('');
};
const postalCode = z.string().trim().regex(POSTAL_CODE_RE, 'Código postal no válido (5 cifras)');
const isProvince = (v: string) => (PROVINCES as readonly string[]).includes(v);
const province = z.string({ error: 'Elige la provincia' }).refine(isProvince, 'Elige la provincia');

/** Campos en plano: los errores de Astro se agrupan por el primer nivel del path. */
const orderInput = z
  .object({
    lines: z
      .array(
        z.object({
          productId: z.string().min(1).max(100),
          size: z.enum(SIZES),
          quantity: z.number().int().min(1).max(MAX_QUANTITY),
        }),
      )
      .min(1, 'No has seleccionado ninguna camiseta')
      .max(50, 'Demasiadas líneas en un mismo pedido'),
    email: z.email({ error: 'Email no válido' }).trim().max(LIMIT.email),
    firstName: text(LIMIT.firstName, 'Escribe tu nombre'),
    lastName: text(LIMIT.lastName, 'Escribe tus apellidos'),
    phone: z.string().transform((v, ctx) => {
      const phone = normalizePhone(v);
      if (!phone) {
        ctx.addIssue({ code: 'custom', message: 'Teléfono no válido (9 cifras, o con prefijo +XX)' });
        return z.NEVER;
      }
      return phone;
    }),
    phoneConsent: z.boolean().refine((v) => v, 'Necesitamos tu permiso para dárselo al transportista'),
    street: text(LIMIT.street, 'Escribe la calle y el número'),
    extra: text(LIMIT.extra),
    city: text(LIMIT.city, 'Escribe la ciudad'),
    province,
    postalCode,
    billingDifferent: z.boolean(),
    billingName: text(LIMIT.billingName),
    billingTaxId: text(LIMIT.taxId),
    billingStreet: text(LIMIT.street),
    billingExtra: text(LIMIT.extra),
    billingCity: text(LIMIT.city),
    billingProvince: z.string().default(''),
    billingPostalCode: z.string().trim().default(''),
  })
  .check(
    z.superRefine(
      (d, ctx) => {
        // Con `when` corre aunque otros campos hayan fallado (así salen todos los errores a la
        // vez), de modo que aquí los valores pueden venir sin validar: se comprueba el tipo.
        const failed = new Set(ctx.issues.map((i) => String(i.path?.[0])));
        const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
        const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
        // El CP manda: si no casa con la provincia, el paquete se pierde.
        const matches = (cpField: string, cp: string, prov: string) => {
          const expected = provinceFromPostalCode(cp);
          if (expected && expected !== prov) issue(cpField, `Este código postal es de ${expected}`);
        };
        if (!failed.has('postalCode') && !failed.has('province')) matches('postalCode', str(d.postalCode), str(d.province));
        if (d.billingDifferent !== true) return;

        const required: [string, string][] = [
          ['billingName', 'Escribe el nombre o la razón social'],
          ['billingStreet', 'Escribe la calle y el número'],
          ['billingCity', 'Escribe la ciudad'],
        ];
        for (const [field, message] of required) {
          if (!failed.has(field) && !str(d[field as keyof typeof d])) issue(field, message);
        }
        const prov = str(d.billingProvince);
        const cp = str(d.billingPostalCode);
        if (!isProvince(prov)) issue('billingProvince', 'Elige la provincia');
        if (!POSTAL_CODE_RE.test(cp)) issue('billingPostalCode', 'Código postal no válido (5 cifras)');
        else matches('billingPostalCode', cp, prov);
      },
      { when: (payload) => typeof payload.value === 'object' && payload.value !== null },
    ),
  );

export const server = {
  checkout: {
    /**
     * Pago SIMULADO: registra el pedido como pagado sin cobrar. Con Stripe, este paso creará la
     * sesión de pago y el pedido se registrará en el webhook al confirmarse el cobro.
     */
    placeOrder: defineAction({
      input: orderInput,
      handler: async (input, ctx) => {
        let ip = 'desconocida';
        try {
          ip = ctx.clientAddress;
        } catch {
          // Sin IP (p. ej. detrás de un proxy sin cabeceras): límite común.
        }
        if (!allow(`order:${ip}`, 5, 10 * 60_000)) {
          throw new ActionError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Demasiados pedidos seguidos. Espera unos minutos y vuelve a intentarlo.',
          });
        }
        const address = (prefix: '' | 'billing') => {
          const f = (name: string) => {
            const key = prefix ? `${prefix}${name[0].toUpperCase()}${name.slice(1)}` : name;
            return String(input[key as keyof typeof input] ?? '');
          };
          return { street: f('street'), extra: f('extra'), city: f('city'), province: f('province'), postalCode: f('postalCode') };
        };
        try {
          const { order, token } = placeOrder({
            lines: input.lines,
            email: input.email,
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone,
            shippingAddress: address(''),
            billing: input.billingDifferent
              ? { ...address('billing'), name: input.billingName, taxId: input.billingTaxId.toUpperCase() }
              : null,
          });
          // Sin await: el correo no retrasa la confirmación; el resultado queda anotado en el pedido.
          void sendOrderEmail(order, ctx.url.origin);
          return { code: order.code, token };
        } catch (error) {
          if (error instanceof OrderRejectedError) {
            throw new ActionError({ code: 'CONFLICT', message: error.message });
          }
          throw error;
        }
      },
    }),
  },

  admin: {
    login: defineAction({
      input: z.object({ password: z.string() }),
      handler: async ({ password }, ctx) => {
        if (!checkPassword(password)) {
          await new Promise((r) => setTimeout(r, 600)); // frena la fuerza bruta
          throw new ActionError({ code: 'UNAUTHORIZED', message: 'Contraseña incorrecta.' });
        }
        await signIn(ctx);
        return { ok: true };
      },
    }),

    logout: defineAction({
      handler: async (_, ctx) => {
        signOut(ctx);
        return { ok: true };
      },
    }),

    saveProduct: defineAction({
      accept: 'form',
      input: productForm,
      handler: async (input, ctx) => {
        await requireAdmin(ctx);
        const isNew = !input.id;
        const id = input.id ?? newProductId(input.name);
        if (!isNew && !getProduct(id)) {
          throw new ActionError({ code: 'NOT_FOUND', message: 'La camiseta ya no existe.' });
        }

        const data: ProductInput = {
          name: input.name,
          description: input.description ?? '',
          film: input.film ?? '',
          year: input.year ?? null,
          director: input.director ?? '',
          tagline: input.tagline ?? '',
          priceCents: Math.round(input.price * 100),
          discountPercent: input.discountPercent,
          stock: Object.fromEntries(SIZES.map((s) => [s, input[`stock_${s}`]])) as Record<Size, number>,
          releasedAt: input.releasedAt,
          isFeatured: input.isFeatured,
        };

        // undefined = conservar la imagen actual; null = quitarla.
        let image: string | null | undefined;
        if (input.image && input.image.size > 0) {
          try {
            image = await saveImage(input.image, id);
          } catch (error) {
            if (error instanceof InvalidImageError) {
              throw new ActionError({ code: 'BAD_REQUEST', message: error.message });
            }
            throw error;
          }
        } else if (input.removeImage) {
          image = null;
        }

        const previous = isNew ? null : getImageName(id);
        try {
          if (isNew) createProduct(id, data, image ?? null);
          else updateProduct(id, data, image);
        } catch (error) {
          if (image) await deleteImage(image);
          throw error;
        }
        if (image !== undefined && previous && previous !== image) await deleteImage(previous);
        return { id, name: data.name };
      },
    }),

    deleteProduct: defineAction({
      input: productId,
      handler: async ({ id }, ctx) => {
        await requireAdmin(ctx);
        const image = getImageName(id);
        if (!deleteProduct(id)) {
          throw new ActionError({ code: 'NOT_FOUND', message: 'La camiseta ya no existe.' });
        }
        await deleteImage(image);
        return { id };
      },
    }),

    saveShipping: defineAction({
      input: shippingInput,
      handler: async (input, ctx) => {
        await requireAdmin(ctx);
        saveShippingSettings(input);
        return input;
      },
    }),

    setOrderStatus: defineAction({
      input: z.object({ code: z.string().min(1).max(20), status: z.enum(ORDER_STATUSES) }),
      handler: async ({ code, status }, ctx) => {
        await requireAdmin(ctx);
        try {
          const order = setOrderStatus(code, status);
          if (!order) throw new ActionError({ code: 'NOT_FOUND', message: 'El pedido no existe.' });
          return order;
        } catch (error) {
          if (error instanceof OrderRejectedError) {
            throw new ActionError({ code: 'CONFLICT', message: error.message });
          }
          throw error;
        }
      },
    }),

    resendOrderEmail: defineAction({
      input: z.object({ code: z.string().min(1).max(20) }),
      handler: async ({ code }, ctx) => {
        await requireAdmin(ctx);
        const order = getOrderByCode(code);
        if (!order) throw new ActionError({ code: 'NOT_FOUND', message: 'El pedido no existe.' });
        await sendOrderEmail(order, ctx.url.origin);
        const after = getOrderByCode(code)!;
        if (after.emailError) {
          throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: `No se pudo enviar: ${after.emailError}` });
        }
        return { sentAt: after.emailSentAt };
      },
    }),

    setFeatured: defineAction({
      input: productId,
      handler: async ({ id }, ctx) => {
        await requireAdmin(ctx);
        if (!setFeatured(id)) {
          throw new ActionError({ code: 'NOT_FOUND', message: 'La camiseta ya no existe.' });
        }
        return { id };
      },
    }),
  },
};
