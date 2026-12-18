export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [accounts, incomeAgg, expenseAgg, expensesByCategory, categories, recentTransactions] =
    await Promise.all([
      prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.transaction.aggregate({
        where: {
          userId: user.id,
          type: 'INCOME',
          date: { gte: startOfMonth },
        },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.transaction.aggregate({
        where: {
          userId: user.id,
          type: 'EXPENSE',
          date: { gte: startOfMonth },
        },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.transaction.groupBy({
        by: ['categoryId'],
        where: {
          userId: user.id,
          type: 'EXPENSE',
          date: { gte: startOfMonth },
        },
        _sum: { amount: true },
      }),
      prisma.category.findMany({
        where: { userId: user.id },
      }),
      prisma.transaction.findMany({
        where: { userId: user.id },
        include: {
          category: { select: { name: true, color: true } },
          account: { select: { name: true } },
        },
        orderBy: { date: 'desc' },
        take: 10,
      }),
    ])

  const totalBalance = accounts.reduce((sum, acc) => sum + Number(acc.balance), 0)
  const totalIncome = Number(incomeAgg._sum.amount || 0)
  const totalExpense = Number(expenseAgg._sum.amount || 0)

  const categoryMap = new Map(categories.map((c) => [c.id, c]))
  const categoryBreakdown = expensesByCategory
    .map((item) => {
      const cat = item.categoryId ? categoryMap.get(item.categoryId) : null
      return {
        categoryId: item.categoryId,
        name: cat?.name || 'Без категории',
        color: cat?.color || '#94a3b8',
        amount: Number(item._sum.amount || 0),
      }
    })
    .sort((a, b) => b.amount - a.amount)

  return {
    summary: {
      totalBalance,
      totalIncome,
      totalExpense,
      netSavings: totalIncome - totalExpense,
      incomeCount: incomeAgg._count,
      expenseCount: expenseAgg._count,
    },
    accounts: accounts.map((acc) => ({
      ...acc,
      balance: Number(acc.balance),
    })),
    categories,
    categoryBreakdown,
    recentTransactions: recentTransactions.map((tx) => ({
      ...tx,
      amount: Number(tx.amount),
    })),
  }
})
