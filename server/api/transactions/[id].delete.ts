export default defineEventHandler(async (event) => {
  // 1. Проверяем авторизацию
  const { user } = await requireUserSession(event)

  // 2. Получаем ID транзакции из URL
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан ID операции',
    })
  }

  // 3. Ищем транзакцию и убеждаемся, что она принадлежит текущему пользователю
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
  })

  if (!transaction) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Операция не найдена',
    })
  }

  // 4. Атомарно удаляем транзакцию и возвращаем баланс счёта в исходное состояние
  await prisma.$transaction([
    prisma.transaction.delete({
      where: { id },
    }),
    prisma.account.update({
      where: { id: transaction.accountId },
      data: {
        balance:
          transaction.type === 'EXPENSE'
            ? { increment: transaction.amount }
            : { decrement: transaction.amount },
      },
    }),
  ])

  return { success: true }
})
