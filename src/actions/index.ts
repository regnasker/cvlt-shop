import { ActionError, defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { MAX_DISCOUNT_PERCENT, SIZES, type Size } from '../lib/product';
import { SHIPPING_LIMITS } from '../lib/shipping';
import { checkPassword, requireAdmin, signIn, signOut } from '../server/auth';
import { InvalidImageError, deleteImage, saveImage } from '../server/images';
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

export const server = {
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
