<script setup lang="ts">
definePageMeta({
  middleware: 'auth',
})

const { user, clear: clearSession } = useUserSession()
const financeStore = useFinanceStore()

await useAsyncData('dashboard', () => financeStore.fetchDashboard().then(() => true))
const { data: stats, refresh: refreshStats } = await useFetch('/api/stats')

onMounted(() => {
  if (financeStore.accounts.length === 0) {
    financeStore.fetchDashboard()
  }
})

// --- Новая операция ---
const amount = ref<number | null>(null)
const type = ref<'EXPENSE' | 'INCOME'>('EXPENSE')
const accountId = ref('')
const categoryId = ref('')
const description = ref('')
const formError = ref('')
const isSaving = ref(false)

watchEffect(() => {
  if (!accountId.value && financeStore.accounts.length > 0) {
    accountId.value = financeStore.accounts[0]!.id
  }
})

const filteredCategories = computed(() =>
  financeStore.categories.filter((c) => c.type === type.value)
)

watch(type, () => {
  categoryId.value = ''
})

function formatMoney(val: number) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(val)
}

async function handleAddTransaction() {
  if (!amount.value || amount.value <= 0 || !accountId.value) return
  formError.value = ''
  isSaving.value = true

  try {
    await financeStore.addTransaction({
      amount: amount.value,
      type: type.value,
      accountId: accountId.value,
      categoryId: categoryId.value || null,
      description: description.value || undefined,
    })
await refreshStats()

    amount.value = null
    description.value = ''
  } catch (err: any) {
    formError.value = err?.data?.statusMessage || 'Не удалось сохранить операцию'
  } finally {
    isSaving.value = false
  }
}

// --- Удаление операции ---
const deletingId = ref<string | null>(null)

async function handleDeleteTransaction(id: string) {
  if (!confirm('Удалить эту операцию? Баланс счёта будет пересчитан.')) return

  deletingId.value = id
  try {
    await financeStore.deleteTransaction(id)
  } catch (err: any) {
    alert(err?.data?.statusMessage || 'Не удалось удалить операцию')
  } finally {
    deletingId.value = null
  }
}

// --- Новый счёт ---
const newAccountName = ref('')
const newAccountBalance = ref<number | null>(null)
const isCreatingAccount = ref(false)

async function handleCreateAccount() {
  if (!newAccountName.value.trim()) return
  isCreatingAccount.value = true

  try {
    await financeStore.addAccount({
      name: newAccountName.value.trim(),
      balance: newAccountBalance.value || 0,
    })
    newAccountName.value = ''
    newAccountBalance.value = null
  } catch (err: any) {
    alert(err?.data?.statusMessage || 'Не удалось создать счёт')
  } finally {
    isCreatingAccount.value = false
  }
}

// --- Новая категория ---
const newCategoryName = ref('')
const newCategoryType = ref<'EXPENSE' | 'INCOME'>('EXPENSE')
const newCategoryColor = ref('#f59e0b')
const isCreatingCategory = ref(false)

async function handleCreateCategory() {
  if (!newCategoryName.value.trim()) return
  isCreatingCategory.value = true

  try {
    await financeStore.addCategory({
      name: newCategoryName.value.trim(),
      type: newCategoryType.value,
      color: newCategoryColor.value,
    })
    newCategoryName.value = ''
  } catch (err: any) {
    alert(err?.data?.statusMessage || 'Не удалось создать категорию')
  } finally {
    isCreatingCategory.value = false
  }
}

async function handleDeleteCategory(id: string) {
  if (!confirm('Удалить эту категорию?')) return

  try {
    await financeStore.deleteCategory(id)
    if (categoryId.value === id) {
      categoryId.value = ''
    }
  } catch (err: any) {
    alert(err?.data?.statusMessage || 'Не удалось удалить категорию')
  }
}


// --- Выход ---
async function handleLogout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clearSession()
  await navigateTo('/login')
}
</script>


<template>
  <div class="mx-auto max-w-5xl px-4 py-8">
    <!-- Шапка -->
    <header class="flex items-center justify-between border-b border-slate-200 pb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Nuxt Finance</h1>
        <p class="text-sm text-slate-500">Привет, {{ user?.name || user?.email }}</p>
      </div>
      <button
        type="button"
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        @click="handleLogout"
      >
        Выйти
      </button>
    </header>

    <!-- Карточки агрегированной статистики -->
    <section class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl bg-white p-5 shadow-sm border border-slate-200">
        <p class="text-sm text-slate-500">Общий баланс</p>
        <p class="mt-2 text-2xl font-bold text-slate-900">
          {{ formatMoney(financeStore.summary.totalBalance) }}
        </p>
      </div>

      <div class="rounded-xl bg-white p-5 shadow-sm border border-slate-200">
        <p class="text-sm text-slate-500">Доходы за месяц</p>
        <p class="mt-2 text-2xl font-bold text-emerald-600">
          +{{ formatMoney(financeStore.summary.totalIncome) }}
        </p>
      </div>

      <div class="rounded-xl bg-white p-5 shadow-sm border border-slate-200">
        <p class="text-sm text-slate-500">Расходы за месяц</p>
        <p class="mt-2 text-2xl font-bold text-rose-600">
          -{{ formatMoney(financeStore.summary.totalExpense) }}
        </p>
      </div>

      <div class="rounded-xl bg-white p-5 shadow-sm border border-slate-200">
        <p class="text-sm text-slate-500">Остаток за месяц</p>
        <p
          class="mt-2 text-2xl font-bold"
          :class="financeStore.summary.netSavings >= 0 ? 'text-indigo-600' : 'text-rose-600'"
        >
          {{ formatMoney(financeStore.summary.netSavings) }}
        </p>
      </div>
    </section>

    <div class="mt-8 grid gap-8 lg:grid-cols-3">
      <!-- Форма добавления операции -->
      <section class="rounded-xl bg-white p-6 shadow-sm border border-slate-200 lg:col-span-1">
        <h2 class="text-lg font-semibold text-slate-900">Новая операция</h2>

        <form class="mt-4 space-y-4" @submit.prevent="handleAddTransaction">
          <div class="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              class="rounded-md py-1.5 text-sm font-medium transition"
              :class="type === 'EXPENSE' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-600'"
              @click="type = 'EXPENSE'"
            >
              Расход
            </button>
            <button
              type="button"
              class="rounded-md py-1.5 text-sm font-medium transition"
              :class="type === 'INCOME' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-600'"
              @click="type = 'INCOME'"
            >
              Доход
            </button>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700">Сумма (₽)</label>
            <input
              v-model.number="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="1500"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700">Счёт</label>
            <select
              v-model="accountId"
              required
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option v-for="acc in financeStore.accounts" :key="acc.id" :value="acc.id">
                {{ acc.name }} ({{ formatMoney(acc.balance) }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700">Категория</label>
            <select
              v-model="categoryId"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Без категории</option>
              <option v-for="cat in filteredCategories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700">Комментарий</label>
            <input
              v-model="description"
              type="text"
              placeholder="Например: Продукты на неделю"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <p v-if="formError" class="text-sm text-rose-600">{{ formError }}</p>

          <button
            type="submit"
            :disabled="isSaving"
            class="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {{ isSaving ? 'Сохранение...' : 'Добавить операцию' }}
          </button>
        </form>
      </section>
        <!-- 2. Форма добавления нового счёта -->
        <section class="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 class="text-base font-semibold text-slate-900">Новый счёт</h2>

          <form class="mt-3 space-y-3" @submit.prevent="handleCreateAccount">
            <div>
              <input
                v-model="newAccountName"
                type="text"
                required
                placeholder="Название (напр. Наличные)"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <input
                v-model.number="newAccountBalance"
                type="number"
                step="0.01"
                min="0"
                placeholder="Начальный баланс (₽)"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              :disabled="isCreatingAccount"
              class="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              {{ isCreatingAccount ? 'Создание...' : '+ Добавить счёт' }}
            </button>
          </form>
        </section>

        <!-- 3. Форма добавления новой категории -->
        <section class="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 class="text-base font-semibold text-slate-900">Новая категория</h2>

          <form class="mt-3 space-y-3" @submit.prevent="handleCreateCategory">
            <div class="flex gap-2">
              <input
                v-model="newCategoryName"
                type="text"
                required
                placeholder="Название (напр. Кафе)"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <input
                v-model="newCategoryColor"
                type="color"
                title="Цвет категории"
                class="h-9.5 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              />
            </div>

            <select
              v-model="newCategoryType"
              class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="EXPENSE">Для расходов</option>
              <option value="INCOME">Для доходов</option>
            </select>

            <button
              type="submit"
              :disabled="isCreatingCategory"
              class="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              {{ isCreatingCategory ? 'Создание...' : '+ Добавить категорию' }}
            </button>
          </form>

                    <!-- Список существующих категорий с удалением -->
          <div v-if="financeStore.categories.length > 0" class="mt-4 border-t border-slate-100 pt-3">
            <p class="mb-2 text-xs font-medium text-slate-500">Ваши категории:</p>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="cat in financeStore.categories"
                :key="cat.id"
                class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
              >
                <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: cat.color }" />
                {{ cat.name }}
                <button
                  type="button"
                  title="Удалить категорию"
                  class="ml-0.5 text-slate-400 hover:text-rose-600"
                  @click="handleDeleteCategory(cat.id)"
                >
                  ×
                </button>
              </span>
            </div>
          </div>
        </section>

      <!-- Правая колонка: Расходы по категориям + История -->
      <div class="space-y-8 lg:col-span-2">
        <!-- Разбивка расходов по категориям -->
        <section class="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 class="text-lg font-semibold text-slate-900">Расходы по категориям (за месяц)</h2>

          <div v-if="financeStore.categoryBreakdown.length === 0" class="mt-4 text-sm text-slate-500">
            Расходов в этом месяце пока нет.
          </div>

          <div v-else class="mt-4 space-y-3">
            <div
              v-for="item in financeStore.categoryBreakdown"
              :key="item.name"
              class="flex items-center justify-between"
            >
              <div class="flex items-center gap-2.5">
                <span
                  class="h-3 w-3 rounded-full"
                  :style="{ backgroundColor: item.color }"
                />
                <span class="text-sm font-medium text-slate-700">{{ item.name }}</span>
              </div>
              <span class="text-sm font-semibold text-slate-900">
                {{ formatMoney(item.amount) }}
              </span>
            </div>
          </div>
        </section>

        <!-- Последние транзакции -->
        <section class="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <h2 class="text-lg font-semibold text-slate-900">Последние операции</h2>

          <div v-if="financeStore.recentTransactions.length === 0" class="mt-4 text-sm text-slate-500">
            Операций пока нет. Добавьте первую слева!
          </div>

                    <ul v-else class="mt-4 divide-y divide-slate-100">
            <li
              v-for="tx in financeStore.recentTransactions"
              :key="tx.id"
              class="flex items-center justify-between py-3"
            >
              <div>
                <p class="text-sm font-medium text-slate-900">
                  {{ tx.description || tx.category?.name || 'Операция' }}
                </p>
                <p class="text-xs text-slate-500">
                  {{ tx.account.name }} • {{ new Date(tx.date).toLocaleDateString('ru-RU') }}
                </p>
              </div>

              <div class="flex items-center gap-3">
                <span
                  class="text-sm font-semibold"
                  :class="tx.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'"
                >
                  {{ tx.type === 'INCOME' ? '+' : '-' }}{{ formatMoney(tx.amount) }}
                </span>

                <button
                  type="button"
                  title="Удалить операцию"
                  :disabled="deletingId === tx.id"
                  class="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  @click="handleDeleteTransaction(tx.id)"
                >
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </li>
          </ul>

        </section>
      </div>
    </div>
</div>
</template>
