import { z } from 'zod'

const createAccountSchema = z.object({
  name: z.string().min(1, 'Введите название счёта').max(50),
  balance: z.coerce.number().min(0, 'Начальный баланс не может быть отрицательным').default(0),
})

export default defineEventHandler(async (event) => {
  // 1. Проверяем авторизацию
  const { user } = await requireUserSession(event)

  // 2. Валидируем входящие данные
  const body = await readBody(event)
  const parsed = createAccountSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Ошибка валидации',
    })
  }

  const { name, balance } = parsed.data

  // 3. Создаём счёт в БД
  const account = await prisma.account.create({
    data: {
      name,
      balance,
      currency: 'RUB',
      userId: user.id,
    },
  })

  return {
    account: {
      ...account,
      balance: Number(account.balance),
    },
  }
})
