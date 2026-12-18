import { z } from 'zod'

const registerSchema = z.object({
  email: z.string().email('Некорректный формат email'),
  password: z.string().min(6, 'Пароль должен содержать минимум 6 символов'),
  name: z.string().min(2, 'Имя должно содержать минимум 2 символа').optional(),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = registerSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Ошибка валидации',
    })
  }

  const { email, password, name } = parsed.data

  const existingUser = await prisma.user.findUnique({
    where: { email },
  })

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Пользователь с таким email уже существует',
    })
  }

  const passwordHash = await hashPassword(password)

  const user = await prisma.user.create({
    data: {
      email,
      name: name || email.split('@')[0],
      passwordHash,
      accounts: {
        create: {
          name: 'Основной счёт',
          balance: 0,
          currency: 'RUB',
        },
      },
      categories: {
        create: [
          { name: 'Зарплата', type: 'INCOME', color: '#10b981' },
          { name: 'Продукты', type: 'EXPENSE', color: '#ef4444' },
          { name: 'Транспорт', type: 'EXPENSE', color: '#3b82f6' },
        ],
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
    },
  })

  await setUserSession(event, {
    user,
  })

  return { user }
})
