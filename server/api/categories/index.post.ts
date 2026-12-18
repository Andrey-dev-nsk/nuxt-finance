import { z } from 'zod'

const createCategorySchema = z.object({
  name: z.string().min(1, 'Введите название категории').max(50),
  type: z.enum(['INCOME', 'EXPENSE']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Некорректный цвет').default('#6366f1'),
})

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)

  const body = await readBody(event)
  const parsed = createCategorySchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Ошибка валидации',
    })
  }

  const { name, type, color } = parsed.data

  // Проверяем, нет ли уже категории с таким же именем и типом (без учёта регистра)
  const existing = await prisma.category.findFirst({
    where: {
      userId: user.id,
      type,
      name: { equals: name, mode: 'insensitive' },
    },
  })

  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Такая категория уже существует',
    })
  }

  const category = await prisma.category.create({
    data: {
      name,
      type,
      color,
      userId: user.id,
    },
  })

  return { category }
})
