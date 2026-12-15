export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан ID категории',
    })
  }

  // Проверяем, что категория принадлежит пользователю
  const category = await prisma.category.findFirst({
    where: { id, userId: user.id },
  })

  if (!category) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория не найдена',
    })
  }

  // Удаляем категорию (у связанных операций categoryId автоматически станет null благодаря onDelete: SetNull в схеме БД)
  await prisma.category.delete({
    where: { id },
  })

  return { success: true }
})
