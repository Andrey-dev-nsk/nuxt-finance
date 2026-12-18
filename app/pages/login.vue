<script setup lang="ts">
const { fetch: refreshSession, loggedIn } = useUserSession()

// Если уже авторизован — сразу на дашборд
if (loggedIn.value) {
  await navigateTo('/')
}

const isRegister = ref(false)
const email = ref('')
const password = ref('')
const name = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)

async function handleSubmit() {
  errorMessage.value = ''
  isSubmitting.value = true

  try {
    const endpoint = isRegister.value ? '/api/auth/register' : '/api/auth/login'
    const body = isRegister.value
      ? { email: email.value, password: password.value, name: name.value || undefined }
      : { email: email.value, password: password.value }

    await $fetch(endpoint, {
      method: 'POST',
      body,
    })

    // Обновляем состояние сессии на клиенте и переходим на главную
    await refreshSession()
    await navigateTo('/')
  } catch (err: any) {
    errorMessage.value = err?.data?.statusMessage || 'Произошла ошибка'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-200">
      <h1 class="text-2xl font-bold text-slate-900">
        {{ isRegister ? 'Регистрация в Nuxt Finance' : 'Вход в Nuxt Finance' }}
      </h1>
      <p class="mt-1 text-sm text-slate-500">
        {{ isRegister ? 'Создайте аккаунт для учёта доходов и расходов' : 'Введите данные вашего аккаунта' }}
      </p>

      <form class="mt-6 space-y-4" @submit.prevent="handleSubmit">
        <div v-if="isRegister">
          <label class="block text-sm font-medium text-slate-700">Имя</label>
          <input
            v-model="name"
            type="text"
            placeholder="Андрей"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700">Email</label>
          <input
            v-model="email"
            type="email"
            required
            placeholder="you@example.com"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700">Пароль</label>
          <input
            v-model="password"
            type="password"
            required
            placeholder="Минимум 6 символов"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <p v-if="errorMessage" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          :disabled="isSubmitting"
          class="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ isSubmitting ? 'Загрузка...' : isRegister ? 'Создать аккаунт' : 'Войти' }}
        </button>
      </form>

      <div class="mt-6 text-center text-sm text-slate-600">
        <button
          type="button"
          class="font-medium text-indigo-600 hover:underline"
          @click="isRegister = !isRegister; errorMessage = ''"
        >
          {{ isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться' }}
        </button>
      </div>
    </div>
  </div>
</template>
