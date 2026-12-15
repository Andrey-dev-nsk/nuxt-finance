export default defineNuxtRouteMiddleware(() => {
  const { loggedIn } = useUserSession()

  // Если пользователь не авторизован — отправляем на страницу входа
  if (!loggedIn.value) {
    return navigateTo('/login')
  }
})
