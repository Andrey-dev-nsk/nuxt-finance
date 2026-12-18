import { z } from 'zod'

const createTransactionSchema = z.object({
  amount: z.coerce.number().positive('Сумма должна быть больше нуля'),
  type: z.enum(['INCOME', 'EXPENSE']),
  accountId: z.string().min(1, 'Выберите счёт'),
  categoryId: z.string().optional().nullable(),
  description: z.string().max(255).optional(),
  date: z.coerce.date().optional(),
})

export default defineEventHandler(async (event) => {
  // 1. Проверяем авторизацию
  const { user } = await requireUserSession(event)

  // 2. Валидируем данные из формы через Zod
  const body = await readBody(event)
  const parsed = createTransactionSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Ошибка валидации',
    })
  }

  const { amount, type, accountId, categoryId, description, date } = parsed.data

  // 3. Проверяем, что счёт принадлежит текущему пользователю
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId: user.id },
  })

  if (!account) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Счёт не найден',
    })
  }

  // 4. Атомарно создаём транзакцию и обновляем баланс счёта
  const [transaction] = await prisma.$transaction([
    prisma.transaction.create({
      data: {
        amount,
        type,
        description,
        date: date || new Date(),
        userId: user.id,
        accountId,
        categoryId: categoryId || null,
      },
      include: {
        category: true,
        account: true,
      },
    }),
    prisma.account.update({
      where: { id: accountId },
      data: {
        balance:
          type === 'INCOME'
            ? { increment: amount }
            : { decrement: amount },
      },
    }),
  ])

  return { transaction }
})
