import { defineStore } from 'pinia'


export interface DashboardSummary {
  totalBalance: number
  totalIncome: number
  totalExpense: number
  netSavings: number
  incomeCount: number
  expenseCount: number
}

export interface AccountItem {
  id: string
  name: string
  balance: number
  currency: string
}

export interface CategoryItem {
  id: string
  name: string
  type: 'INCOME' | 'EXPENSE'
  color: string
}

export interface CategoryBreakdownItem {
  categoryId: string | null
  name: string
  color: string
  amount: number
}

export interface TransactionItem {
  id: string
  amount: number
  type: 'INCOME' | 'EXPENSE'
  description: string | null
  date: string
  category: { name: string; color: string } | null
  account: { name: string }
}

interface DashboardResponse {
  summary: DashboardSummary
  accounts: AccountItem[]
  categories: CategoryItem[]
  categoryBreakdown: CategoryBreakdownItem[]
  recentTransactions: TransactionItem[]
}


export const useFinanceStore = defineStore('finance', () => {
  const summary = ref<DashboardSummary>({
    totalBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    netSavings: 0,
    incomeCount: 0,
    expenseCount: 0,
  })

  const accounts = ref<AccountItem[]>([])
  const categories = ref<CategoryItem[]>([])
  const categoryBreakdown = ref<CategoryBreakdownItem[]>([])
  const recentTransactions = ref<TransactionItem[]>([])
  const isLoading = ref(false)

  // Загрузка всей статистики и списков с сервера
  async function fetchDashboard() {
    isLoading.value = true
    try {
      const requestFetch = useRequestFetch()
      const data = (await requestFetch('/api/dashboard/stats')) as DashboardResponse

      summary.value = data.summary
      accounts.value = data.accounts
      categories.value = data.categories
      categoryBreakdown.value = data.categoryBreakdown
      recentTransactions.value = data.recentTransactions
    } finally {
      isLoading.value = false
    }
  }

  // Создание новой операции и мгновенное обновление статистики
  async function addTransaction(payload: {
    amount: number
    type: 'INCOME' | 'EXPENSE'
    accountId: string
    categoryId?: string | null
    description?: string
  }) {
    await $fetch('/api/transactions', {
      method: 'POST',
      body: payload,
    })



    // Перезагружаем агрегированную статистику и баланс
    await fetchDashboard()
  }

 // Удаление операции по ID и обновление статистики
  async function deleteTransaction(id: string) {
    await $fetch(`/api/transactions/${id}`, {
      method: 'DELETE',
    })

    await fetchDashboard()
  }

    // Создание нового счёта
  async function addAccount(payload: { name: string; balance?: number }) {
    await $fetch('/api/accounts', {
      method: 'POST',
      body: payload,
    })

    await fetchDashboard()
  }

    // Создание новой категории
  async function addCategory(payload: {
    name: string
    type: 'INCOME' | 'EXPENSE'
    color?: string
  }) {
    await $fetch('/api/categories', {
      method: 'POST',
      body: payload,
    })

    await fetchDashboard()
  }
  
// Удаление категории по ID
  async function deleteCategory(id: string) {
    await $fetch(`/api/categories/${id}`, {
      method: 'DELETE',
    })

    await fetchDashboard()
  }

  return {
    summary,
    accounts,
    categories,
    categoryBreakdown,
    recentTransactions,
    isLoading,
    fetchDashboard,
    addTransaction,
    deleteTransaction, // <-- добавили сюда
    addAccount,   // <-- добавили
    addCategory,  // <-- добавили
    deleteCategory, // <--добавили
  } 
})
